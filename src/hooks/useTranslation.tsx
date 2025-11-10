import { useState, useEffect, useCallback, useRef } from 'react';
import { Room, RoomEvent, RemoteParticipant, TrackPublication } from 'livekit-client';
import { setLogLevel, LogLevel, RoomEvent } from 'livekit-client';

export type SegmentStatus = 'queued' | 'speaking' | 'completed';

export interface TranscriptSegment {
  id: string;
  text: string;
  status: SegmentStatus;
  languageCode: string;
  timestamp: number;
}

export interface TranslationState {
  sourceSegments: TranscriptSegment[];
  targetSegments: TranscriptSegment[];
  sourceStatus: 'idle' | 'speaking' | 'updated';
  targetStatus: 'idle' | 'queued' | 'speaking';
  connectionStatus: 'disconnected' | 'connecting' | 'connected' | 'error';
  targetLanguage: string;
  targetLanguageLabel: string;
  room: Room | null;
  isSpeaking: boolean;
  microphoneEnabled: boolean;
  activeTargetSegmentId: string | null;
}

interface TranslationPayload {
  type: string;
  segment_id?: string;
  language?: string;
  language_code?: string;
  languageCode?: string;
  text?: string;
  status?: SegmentStatus | 'idle';
  timestamp?: number;
  language_id?: string;
  languageId?: string;
  enabled?: boolean;
}

const MAX_SEGMENTS = 50;

const initialState: TranslationState = {
  sourceSegments: [],
  targetSegments: [],
  sourceStatus: 'idle',
  targetStatus: 'idle',
  connectionStatus: 'disconnected',
  targetLanguage: 'hi-IN',
  targetLanguageLabel: 'हिन्दी (Hindi)',
  room: null,
  isSpeaking: false,
  microphoneEnabled: false,
  activeTargetSegmentId: null,
};

const insertOrUpdateSegment = (
  segments: TranscriptSegment[],
  incoming: TranscriptSegment
): TranscriptSegment[] => {
  const index = segments.findIndex((segment) => segment.id === incoming.id);
  if (index >= 0) {
    const next = [...segments];
    next[index] = { ...next[index], ...incoming };
    return next;
  }

  return [...segments, incoming].slice(-MAX_SEGMENTS);
};

const removeAudioElement = (publication: TrackPublication) => {
  if (publication.track?.kind === 'audio') {
    publication.track.detach().forEach((element) => element.remove());
  }
};

export const useTranslation = () => {
  const roomRef = useRef<Room | null>(null);
  const targetLanguageRef = useRef<string>(initialState.targetLanguage);
  const microphoneEnabledRef = useRef<boolean>(false);

  const [state, setState] = useState<TranslationState>(initialState);

  const publishData = useCallback(async (room: Room, payload: Record<string, unknown>) => {
    try {
      const encoder = new TextEncoder();
      await room.localParticipant.publishData(encoder.encode(JSON.stringify(payload)), {
        reliable: true,
      });
    } catch (error) {
      console.error('Failed to publish data payload', payload, error);
    }
  }, []);

  const sendTargetLanguage = useCallback(
    async (room: Room, languageId: string) => {
      await publishData(room, {
        type: 'set_target_language',
        language_id: languageId,
      });
    },
    [publishData]
  );

  const connectToRoom = useCallback(
    async (url: string, token: string) => {
      try {
        setState((prev) => ({ ...prev, connectionStatus: 'connecting' }));

        // Enable verbose LiveKit logs for connection troubleshooting
        setLogLevel(LogLevel.debug);

        const room = new Room({
          adaptiveStream: true,
          dynacast: true,
        });

        room.on(RoomEvent.DataReceived, (payload: Uint8Array, participant) => {
          try {
            const message: TranslationPayload = JSON.parse(new TextDecoder().decode(payload));
            if (!message.type) {
              return;
            }

            switch (message.type) {
              case 'source_transcription': {
                if (!message.segment_id || !message.text) {
                  break;
                }
                const segment: TranscriptSegment = {
                  id: message.segment_id,
                  text: message.text,
                  status: 'completed',
                  languageCode: message.language_code ?? 'en-US',
                  timestamp: message.timestamp ?? Date.now(),
                };
                setState((prev) => ({
                  ...prev,
                  sourceSegments: insertOrUpdateSegment(prev.sourceSegments, segment),
                  sourceStatus: 'updated',
                }));
                window.setTimeout(() => {
                  setState((prev) => ({
                    ...prev,
                    sourceStatus: prev.isSpeaking ? 'speaking' : 'idle',
                  }));
                }, 1500);
                break;
              }
              case 'target_transcription': {
                if (!message.segment_id || !message.text) {
                  break;
                }
                const segment: TranscriptSegment = {
                  id: message.segment_id,
                  text: message.text,
                  status: 'queued',
                  languageCode: message.language_code ?? state.targetLanguage,
                  timestamp: message.timestamp ?? Date.now(),
                };
                setState((prev) => ({
                  ...prev,
                  targetSegments: insertOrUpdateSegment(prev.targetSegments, segment),
                  targetStatus: 'queued',
                }));
                break;
              }
              case 'target_segment_status': {
                if (!message.segment_id || !message.status) {
                  break;
                }
                const nextSegmentStatus: SegmentStatus =
                  message.status === 'speaking' ? 'speaking' : 'completed';
                setState((prev) => {
                  const targetSegments = prev.targetSegments.map<TranscriptSegment>((segment) => {
                    if (segment.id === message.segment_id) {
                      return { ...segment, status: nextSegmentStatus };
                    }
                    if (message.status === 'speaking' && segment.status === 'speaking') {
                      return { ...segment, status: 'completed' };
                    }
                    return segment;
                  });

                  return {
                    ...prev,
                    targetSegments,
                    targetStatus: message.status === 'speaking' ? 'speaking' : 'idle',
                    activeTargetSegmentId:
                      message.status === 'speaking'
                        ? message.segment_id ?? null
                        : prev.activeTargetSegmentId === message.segment_id
                        ? null
                        : prev.activeTargetSegmentId,
                  };
                });
                break;
              }
              case 'target_language_changed': {
                const languageCode =
                  message.language_code ?? message.languageCode ?? state.targetLanguage;
                const label = message.language ?? state.targetLanguageLabel;
                targetLanguageRef.current = languageCode;
                setState((prev) => ({
                  ...prev,
                  targetLanguage: languageCode,
                  targetLanguageLabel: label,
                }));
                break;
              }
              default:
                console.warn('Unhandled data message', message, participant?.identity);
            }
          } catch (error) {
            console.error('Failed to parse data payload', error);
          }
        });

        room.on(RoomEvent.ParticipantDisconnected, (participant: RemoteParticipant) => {
          participant.trackPublications.forEach(removeAudioElement);
        });

        room.on(RoomEvent.TrackUnsubscribed, (_track, publication) => {
          removeAudioElement(publication);
        });

        room.on(RoomEvent.TrackSubscribed, (track, _publication, participant) => {
          if (track.kind === 'audio') {
            const audioElement = track.attach();
            audioElement.autoplay = true;
            audioElement.volume = 1.0;
            document.body.appendChild(audioElement);
            console.log('Attached audio track from agent:', participant.identity);
          }
        });

        room.localParticipant.on('isSpeakingChanged', (speaking: boolean) => {
          setState((prev) => ({
            ...prev,
            isSpeaking: speaking,
            sourceStatus: speaking ? 'speaking' : 'idle',
          }));
        });

        room.on(RoomEvent.Connected, () => {
          console.log('[LiveKit] Connected to room', { name: room.name, sid: room.sid });
          setState((prev) => ({ ...prev, connectionStatus: 'connected' }));
        });

        room.on(RoomEvent.Disconnected, () => {
          console.log('[LiveKit] Disconnected from room');
          setState((prev) => ({
            ...prev,
            connectionStatus: 'disconnected',
            sourceStatus: 'idle',
            targetStatus: 'idle',
          }));
        });

        room.on(RoomEvent.ConnectionStateChanged, (state) => {
        console.log('[LiveKit] Connection state changed:', state);
        });

        await room.connect(url, token);
        roomRef.current = room;

        await room.localParticipant.setMicrophoneEnabled(true);
        microphoneEnabledRef.current = true;

        await sendTargetLanguage(room, targetLanguageRef.current);

        setState((prev) => ({
          ...prev,
          room,
          microphoneEnabled: true,
        }));
      } catch (error) {
        console.error('Failed to connect to LiveKit room', error);
        setState((prev) => ({ ...prev, connectionStatus: 'error' }));
      }
    },
    [sendTargetLanguage]
  );

  const disconnectFromRoom = useCallback(async () => {
    const room = roomRef.current;
    if (room) {
      await room.disconnect();
    }
    roomRef.current = null;
    microphoneEnabledRef.current = false;
    setState(initialState);
  }, []);

  const setTargetLanguage = useCallback(
    async (languageId: string) => {
      targetLanguageRef.current = languageId;
      setState((prev) => ({ ...prev, targetLanguage: languageId }));
      const room = roomRef.current;
      if (room && room.state === 'connected') {
        await sendTargetLanguage(room, languageId);
      }
    },
    [sendTargetLanguage]
  );

  const toggleMicrophone = useCallback(async () => {
    const room = roomRef.current;
    if (!room) {
      return;
    }
    const nextEnabled = !microphoneEnabledRef.current;
    try {
      await room.localParticipant.setMicrophoneEnabled(nextEnabled);
      microphoneEnabledRef.current = nextEnabled;
      setState((prev) => ({ ...prev, microphoneEnabled: nextEnabled }));
      await publishData(room, { type: 'toggle_microphone', enabled: nextEnabled });
    } catch (error) {
      console.error('Unable to toggle microphone', error);
    }
  }, [publishData]);

  useEffect(() => {
    return () => {
      if (roomRef.current) {
        roomRef.current.disconnect();
      }
    };
  }, []);

  return {
    ...state,
    connectToRoom,
    disconnectFromRoom,
    setTargetLanguage,
    toggleMicrophone,
  };
};
