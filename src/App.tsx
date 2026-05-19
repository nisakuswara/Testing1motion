/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Upload, Play, Download, CheckCircle2, RotateCcw, AlertCircle, Loader2, Sparkles, Image as ImageIcon, Film } from 'lucide-react';

// Environment variables for Cloudinary
const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

export default function App() {
  const [targetImage, setTargetImage] = useState<string | null>(null);
  const [refVideo, setRefVideo] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [resultVideo, setResultVideo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const uploadToCloudinary = async (file: File): Promise<string> => {
    if (!CLOUD_NAME || !UPLOAD_PRESET) {
      throw new Error("Cloudinary configuration missing. Please check .env");
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", UPLOAD_PRESET);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/upload`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || "Upload to Cloudinary failed");
    }

    const data = await response.json();
    return data.secure_url;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setError(null);

    try {
      const url = await uploadToCloudinary(file);
      if (type === 'image') setTargetImage(url);
      else setRefVideo(url);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const pollStatus = async (requestId: string) => {
    const check = async () => {
      try {
        const response = await fetch(`/api/status/${requestId}`);
        const data = await response.json();

        if (data.status === 'COMPLETED') {
          setResultVideo(data.video?.url || data.output?.video?.url || data.video_url);
          setIsGenerating(false);
          setProgress(100);
        } else if (data.status === 'FAILED') {
          setError("Gagal menghasilkan video. Silakan coba lagi.");
          setIsGenerating(false);
        } else {
          // Continue polling
          setTimeout(check, 3000);
          // Simulate progress increment
          setProgress((prev) => Math.min(prev + 5, 95));
        }
      } catch (err) {
        setError("Error checking status");
        setIsGenerating(false);
      }
    };
    check();
  };

  const startMotionTransfer = async () => {
    if (!targetImage || !refVideo) return;

    setIsGenerating(true);
    setError(null);
    setProgress(5);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_url: targetImage,
          video_url: refVideo,
        }),
      });

      const data = await response.json();

      if (data.request_id) {
        pollStatus(data.request_id);
      } else if (data.video?.url) {
        // Sync response (unlikely for video models but possible)
        setResultVideo(data.video.url);
        setIsGenerating(false);
        setProgress(100);
      } else {
        throw new Error(data.error || "Unexpected response from API");
      }
    } catch (err: any) {
      setError(err.message);
      setIsGenerating(false);
    }
  };

  const reset = () => {
    setTargetImage(null);
    setRefVideo(null);
    setResultVideo(null);
    setError(null);
    setIsGenerating(false);
    setIsUploading(false);
    setProgress(0);
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-orange-500/30">
      {/* Background Glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-orange-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-red-600/10 blur-[120px] rounded-full" />
      </div>

      <div className="relative max-w-lg mx-auto px-6 py-8 pb-32">
        {/* Header */}
        <header className="flex items-center justify-between mb-12">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-orange-500 to-red-600 flex items-center justify-center shadow-lg shadow-orange-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-medium tracking-tight">MotionCraft Mobile</h1>
          </motion.div>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={reset}
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 transition-colors"
          >
            <RotateCcw className="w-5 h-5 text-white/40" />
          </motion.button>
        </header>

        <main className="space-y-8">
          {/* Intro */}
          <section className="space-y-2">
            <motion.h2 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl font-light tracking-tight"
            >
              Transfer <span className="font-medium">Gerakan</span>
            </motion.h2>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-white/50 text-sm"
            >
              Ubah foto diam menjadi hidup dengan gerakan dari video referensi.
            </motion.p>
          </section>

          {/* Upload Areas */}
          <div className="grid grid-cols-1 gap-6">
            {/* Target Image */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="space-y-3"
            >
              <label className="text-xs uppercase tracking-widest font-semibold text-white/30 ml-1">
                Langkah 1: Foto Target
              </label>
              <div 
                onClick={() => imageInputRef.current?.click()}
                className={`relative aspect-[4/5] rounded-[32px] border border-white/10 overflow-hidden cursor-pointer group transition-all ${
                  targetImage ? 'border-orange-500/50' : 'bg-white/5 hover:bg-white/10'
                }`}
              >
                {targetImage ? (
                  <img src={targetImage} alt="Target" className="w-full h-full object-cover" />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4">
                    <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <ImageIcon className="w-6 h-6 text-white/40" />
                    </div>
                    <div>
                      <p className="font-medium text-white/80">Pilih Foto</p>
                      <p className="text-xs text-white/40 mt-1">PNG, JPG dari galeri HP</p>
                    </div>
                  </div>
                )}
                <input 
                  type="file" 
                  ref={imageInputRef} 
                  onChange={(e) => handleFileChange(e, 'image')} 
                  accept="image/*" 
                  className="hidden" 
                />
              </div>
            </motion.div>

            {/* Reference Video */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="space-y-3"
            >
              <label className="text-xs uppercase tracking-widest font-semibold text-white/30 ml-1">
                Langkah 2: Video Referensi
              </label>
              <div 
                onClick={() => videoInputRef.current?.click()}
                className={`relative aspect-[4/5] rounded-[32px] border border-white/10 overflow-hidden cursor-pointer group transition-all ${
                  refVideo ? 'border-orange-500/50' : 'bg-white/5 hover:bg-white/10'
                }`}
              >
                {refVideo ? (
                  <video src={refVideo} className="w-full h-full object-cover" autoPlay loop muted playsInline />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4">
                    <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Film className="w-6 h-6 text-white/40" />
                    </div>
                    <div>
                      <p className="font-medium text-white/80">Pilih Video</p>
                      <p className="text-xs text-white/40 mt-1">MP4 referensi gerakan</p>
                    </div>
                  </div>
                )}
                <input 
                  type="file" 
                  ref={videoInputRef} 
                  onChange={(e) => handleFileChange(e, 'video')} 
                  accept="video/*" 
                  className="hidden" 
                />
              </div>
            </motion.div>
          </div>

          {/* Action Button */}
          <AnimatePresence>
            {!resultVideo && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="pt-4"
              >
                <button
                  disabled={!targetImage || !refVideo || isGenerating || isUploading}
                  onClick={startMotionTransfer}
                  className={`w-full py-5 px-8 rounded-full font-semibold text-lg transition-all flex items-center justify-center gap-3 relative overflow-hidden shadow-2xl ${
                    (!targetImage || !refVideo || isGenerating || isUploading)
                      ? 'bg-white/5 text-white/20 cursor-not-allowed border border-white/5'
                      : 'bg-gradient-to-r from-orange-500 to-red-600 text-white shadow-orange-600/20 active:scale-95'
                  }`}
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin" />
                      Proses Transfer...
                    </>
                  ) : isUploading ? (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin" />
                      Mengunggah Media...
                    </>
                  ) : (
                    <>
                      Mulai Transfer Gerakan
                      <Play className="w-5 h-5 fill-current" />
                    </>
                  )}
                  {isGenerating && (
                    <motion.div 
                      className="absolute bottom-0 left-0 h-1 bg-white"
                      initial={{ width: "0%" }}
                      animate={{ width: `${progress}%` }}
                    />
                  )}
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Error Message */}
          <AnimatePresence>
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center gap-3 text-red-400 text-sm"
              >
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p>{error}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Result Area */}
          <AnimatePresence>
            {resultVideo && (
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6 pt-4"
              >
                <div className="space-y-2 text-center">
                  <div className="flex items-center justify-center gap-2 text-orange-500">
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="text-sm font-semibold uppercase tracking-[0.2em]">Selesai Dibuat</span>
                  </div>
                  <h3 className="text-2xl font-light">Hasil Karya AI Anda</h3>
                </div>

                <div className="relative aspect-[4/5] rounded-[32px] overflow-hidden border-2 border-orange-500 shadow-2xl shadow-orange-500/20">
                  <video 
                    src={resultVideo} 
                    className="w-full h-full object-cover" 
                    controls 
                    autoPlay 
                    loop 
                    playsInline
                  />
                </div>

                <div className="flex gap-4">
                  <a 
                    href={resultVideo} 
                    download="motion-craft-result.mp4"
                    target="_blank"
                    className="flex-1 py-4 px-8 rounded-full bg-white text-black font-semibold flex items-center justify-center gap-3 hover:bg-orange-50 transition-colors"
                  >
                    <Download className="w-5 h-5" />
                    Simpan Video
                  </a>
                  <button 
                    onClick={reset}
                    className="aspect-square flex items-center justify-center p-4 rounded-full bg-white/5 border border-white/10 text-white/60 hover:text-white"
                  >
                    <RotateCcw className="w-6 h-6" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Footer info */}
        <footer className="mt-16 text-center space-y-4">
          <p className="text-xs uppercase tracking-widest text-white/20 font-medium">Powered by AI Technology</p>
          {!CLOUD_NAME && (
             <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs text-left">
                Gunakan file .env untuk mengatur CLOUDINARY_CLOUD_NAME dan CLOUDINARY_UPLOAD_PRESET agar fitur unggah berfungsi.
             </div>
          )}
        </footer>
      </div>
    </div>
  );
}
