import { Box } from "@yamada-ui/react";
import { useEffect, useRef, useState } from "react";
import { CameraCaptureView } from "./CameraCaptureView.tsx";

type CameraCaptureProps = {
  title: string;
  onCapture: (photo: Blob) => void;
  onClose: () => void;
};

async function captureFrame(video: HTMLVideoElement, frame: HTMLDivElement) {
  const videoRect = video.getBoundingClientRect();
  const frameRect = frame.getBoundingClientRect();

  // object-fit: cover scales the video uniformly and centers it in the preview.
  const scale = Math.max(videoRect.width / video.videoWidth, videoRect.height / video.videoHeight);
  const hiddenWidth = (video.videoWidth * scale - videoRect.width) / 2;
  const hiddenHeight = (video.videoHeight * scale - videoRect.height) / 2;
  const x = (frameRect.left - videoRect.left + hiddenWidth) / scale;
  const y = (frameRect.top - videoRect.top + hiddenHeight) / scale;
  const width = frameRect.width / scale;
  const height = frameRect.height / scale;

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const context = canvas.getContext("2d");
  if (!context) return null;

  context.drawImage(video, x, y, width, height, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
}

export function CameraCapture({ title, onCapture, onClose }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [message, setMessage] = useState("カメラを起動しています…");

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let stream: MediaStream | undefined;
    let closed = false;

    async function startCamera(target: HTMLVideoElement) {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMessage("カメラを使うには HTTPS または localhost で開いてください。");
        return;
      }

      try {
        const camera = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "environment" } },
        });

        if (closed) {
          camera.getTracks().forEach((track) => track.stop());
          return;
        }

        stream = camera;
        target.srcObject = stream;
      } catch {
        if (!closed)
          setMessage("カメラを起動できませんでした。接続とアクセス許可を確認してください。");
      }
    }

    void startCamera(video);

    return () => {
      closed = true;
      stream?.getTracks().forEach((track) => track.stop());
      video.srcObject = null;
    };
  }, []);

  async function handleCapture() {
    const video = videoRef.current;
    const frame = frameRef.current;
    if (!ready || capturing || !video || !frame || video.readyState < 2) return;

    setCapturing(true);
    setMessage("");
    const photo = await captureFrame(video, frame).catch(() => null);
    if (videoRef.current !== video) return;

    setCapturing(false);
    if (photo) {
      onCapture(photo);
    } else {
      setMessage("撮影できませんでした。もう一度シャッターを押してください。");
    }
  }

  return (
    <CameraCaptureView
      title={title}
      frameRef={frameRef}
      message={message}
      captureDisabled={!ready || capturing}
      onCapture={handleCapture}
      onClose={onClose}
      preview={
        <Box
          as="video"
          ref={videoRef}
          autoPlay
          muted
          playsInline
          aria-hidden="true"
          display="block"
          boxSize="full"
          objectFit="cover"
          objectPosition="center"
          onCanPlay={() => {
            setReady(true);
            setMessage("");
          }}
          onError={() => {
            setReady(false);
            setMessage("カメラの映像を表示できませんでした。");
          }}
        />
      }
    />
  );
}
