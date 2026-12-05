import { useCallback, useEffect, useRef, useState } from 'react';

const BAR_COUNT = 16;

export default function useWebcam({ withAudio = true } = {}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);

  const [stream, setStream] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [waveformBars, setWaveformBars] = useState(() => Array(BAR_COUNT).fill(8));

  const cleanupAudioAnalyser = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
    setWaveformBars(Array(BAR_COUNT).fill(8));
  }, []);

  const stopWebcam = useCallback(() => {
    cleanupAudioAnalyser();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStream(null);
    setCameraActive(false);
    setMicActive(false);
  }, [cleanupAudioAnalyser]);

  const startAudioAnalyser = useCallback(
    (mediaStream) => {
      cleanupAudioAnalyser();
      const audioTracks = mediaStream.getAudioTracks();
      if (!audioTracks.length) return;

      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;

        const ctx = new AudioCtx();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        const source = ctx.createMediaStreamSource(mediaStream);
        source.connect(analyser);
        audioCtxRef.current = ctx;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          const bars = [];
          for (let i = 0; i < BAR_COUNT; i += 1) {
            const val = dataArray[i % dataArray.length] || 0;
            sum += val;
            bars.push(Math.max(8, Math.min(100, Math.round((val / 255) * 100))));
          }
          const avg = Math.round((sum / BAR_COUNT / 255) * 100);
          setAudioLevel(avg);
          setWaveformBars(bars);
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      } catch {
        // Ignore AudioContext restriction if browser suspends before interaction
      }
    },
    [cleanupAudioAnalyser]
  );

  const startWebcam = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('WebRTC camera API is unavailable in this browser context (requires localhost or HTTPS).');
      return null;
    }

    setIsStarting(true);
    setError('');
    stopWebcam();

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: withAudio,
      });

      streamRef.current = mediaStream;
      setStream(mediaStream);
      setCameraActive(mediaStream.getVideoTracks().some((t) => t.enabled));
      setMicActive(mediaStream.getAudioTracks().some((t) => t.enabled));

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      if (withAudio) {
        startAudioAnalyser(mediaStream);
      }
      return mediaStream;
    } catch (err) {
      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setError('Camera/Microphone permission denied. Allow access in your browser address bar to continue.');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setError('No webcam device detected. Connect a camera and retry.');
      } else {
        setError(err?.message || 'Unable to initialize WebRTC camera stream.');
      }
      return null;
    } finally {
      setIsStarting(false);
    }
  }, [startAudioAnalyser, stopWebcam, withAudio]);

  const toggleMic = useCallback(() => {
    if (!streamRef.current) return;
    const tracks = streamRef.current.getAudioTracks();
    const nextState = !micActive;
    tracks.forEach((t) => {
      t.enabled = nextState;
    });
    setMicActive(nextState);
  }, [micActive]);

  const toggleCamera = useCallback(() => {
    if (!streamRef.current) return;
    const tracks = streamRef.current.getVideoTracks();
    const nextState = !cameraActive;
    tracks.forEach((t) => {
      t.enabled = nextState;
    });
    setCameraActive(nextState);
  }, [cameraActive]);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  useEffect(() => {
    return () => {
      stopWebcam();
    };
  }, [stopWebcam]);

  return {
    videoRef,
    stream,
    cameraActive,
    micActive,
    isStarting,
    error,
    audioLevel,
    waveformBars,
    startWebcam,
    stopWebcam,
    toggleMic,
    toggleCamera,
  };
}
