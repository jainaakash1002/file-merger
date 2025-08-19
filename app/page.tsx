'use client';

import { useState, useRef, ChangeEvent, DragEvent } from 'react';
import { PDFDocument } from 'pdf-lib';
import { Upload, Download, X, FileText, Image as ImageIcon, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface FileWithPreview {
  file: File;
  preview: string;
  id: string;
  type: 'pdf' | 'image';
}

export default function Home() {
  const [selectedFiles, setSelectedFiles] = useState<FileWithPreview[]>([]);
  const [mergedFile, setMergedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [processedFileNames, setProcessedFileNames] = useState<Set<string>>(new Set());
  const [uploadProgress, setUploadProgress] = useState(0);

  const mergePdfsAndImages = async (files: FileWithPreview[]) => {
    if (files.length === 0) return;

    setIsProcessing(true);
    setUploadProgress(0);

    try {
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + Math.random() * 20;
        });
      }, 200);

      if (files.length === 1) {
        const file = files[0].file;
        if (file.type === 'application/pdf') {
          clearInterval(progressInterval);
          setUploadProgress(100);
          setMergedFile(file);
          setPreview(files[0].preview);
          return;
        }
      }

      const mergedPdf = await PDFDocument.create();

      for (const { file } of files) {
        if (file.type === 'application/pdf') {
          const arrayBuffer = await file.arrayBuffer();
          const pdfDoc = await PDFDocument.load(arrayBuffer);
          const pages = await mergedPdf.copyPages(pdfDoc, pdfDoc.getPageIndices());
          pages.forEach((p) => mergedPdf.addPage(p));
        } else {
          const bytes = await file.arrayBuffer();
          let image;
          if (file.type.includes('png')) {
            image = await mergedPdf.embedPng(bytes);
          } else {
            image = await mergedPdf.embedJpg(bytes);
          }
          const maxWidth = 595, maxHeight = 842;
          let { width, height } = image;
          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width *= ratio;
            height *= ratio;
          }
          const page = mergedPdf.addPage([width, height]);
          page.drawImage(image, { x: 0, y: 0, width, height });
        }
      }

      const mergedPdfBytes = await mergedPdf.save();
      const newFile = new File([mergedPdfBytes], `merged-${Date.now()}.pdf`, { type: 'application/pdf' });

      clearInterval(progressInterval);
      setUploadProgress(100);
      setMergedFile(newFile);
      setPreview(URL.createObjectURL(newFile));
    } catch (err) {
      console.error("Error merging files", err);
    } finally {
      setIsProcessing(false);
      setTimeout(() => setUploadProgress(0), 1000);
    }
  };

  const processFiles = (files: File[], shouldMergeWithExisting = false) => {
    const newFiles = files.filter(file => {
      const fileKey = `${file.name}-${file.size}`;
      return !processedFileNames.has(fileKey);
    });

    if (newFiles.length === 0) {
      
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    const processed = files.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      id: Math.random().toString(36).slice(2, 9),
      type: file.type === 'application/pdf' ? 'pdf' as const : 'image' as const,
    }));

    const newFileNames = new Set(processedFileNames);
    newFiles.forEach(file => {
      const fileKey = `${file.name}-${file.size}`;
      newFileNames.add(fileKey);
    });
    setProcessedFileNames(newFileNames);

    const updatedFiles = shouldMergeWithExisting ? [...selectedFiles, ...processed] : processed;
    setSelectedFiles(updatedFiles);
    mergePdfsAndImages(updatedFiles);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    processFiles(files, true);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer.files).filter(
      file => file.type === 'application/pdf' || file.type.startsWith('image/')
    );
    if (files.length > 0) {
      processFiles(files, true);
    }
  };

  const handleDownload = () => {
    if (!mergedFile) return;
    const url = URL.createObjectURL(mergedFile);
    const a = document.createElement('a');
    a.href = url;
    a.download = mergedFile.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const removeFile = (id: string) => {
    const fileToRemove = selectedFiles.find(f => f.id === id);
    const updatedFiles = selectedFiles.filter(f => f.id !== id);

    if (fileToRemove) {
      const fileKey = `${fileToRemove.file.name}-${fileToRemove.file.size}`;
      const newFileNames = new Set(processedFileNames);
      newFileNames.delete(fileKey);
      setProcessedFileNames(newFileNames);
    }

    setSelectedFiles(updatedFiles);
    if (updatedFiles.length > 0) {
      mergePdfsAndImages(updatedFiles);
    } else {
      setMergedFile(null);
      setPreview(null);
    }
  };

  const clearAllFiles = () => {
    setSelectedFiles([]);
    setMergedFile(null);
    setPreview(null);
    setProcessedFileNames(new Set());
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 relative overflow-hidden">
      
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-600/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-pink-400/20 to-indigo-600/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-cyan-400/10 to-blue-600/10 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>

      <div className="container mx-auto px-4 py-8">
        
        <div className="text-center mb-12 relative z-10">
          <div className="inline-flex items-center justify-center p-2 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full mb-6">
            <div className="bg-white rounded-full p-3">
              <FileText className="h-8 w-8 text-blue-600" />
            </div>
          </div>
          <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-gray-900 via-blue-900 to-purple-900 bg-clip-text text-transparent mb-4 animate-fade-in">
            File Merger
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Effortlessly combine multiple PDF files and images into a single document.
            Drag and drop your files or click to browse.
          </p>
          <div className="flex items-center justify-center space-x-6 mt-6 text-sm text-gray-500">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span>Secure & Private</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse delay-300"></div>
              <span>No Server Required</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse delay-700"></div>
              <span>Instant Processing</span>
            </div>
          </div>
        </div>

        <Card className="mb-8 overflow-hidden backdrop-blur-sm bg-white/80 border-0 shadow-2xl relative z-10">
          <CardContent className="p-0">
            <div
              className={`relative border-2 border-dashed rounded-lg p-12 text-center transition-all duration-500 ease-out ${isDragOver
                ? 'border-blue-400 bg-gradient-to-br from-blue-50 to-indigo-50 scale-[1.02] shadow-lg'
                : 'border-gray-300 hover:border-blue-300 hover:bg-gradient-to-br hover:from-gray-50 hover:to-blue-50 hover:shadow-md'
                }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              {isProcessing && (
                <div className="absolute top-0 left-0 right-0 h-1 bg-gray-200 rounded-t-lg overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300 ease-out"
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
              )}

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*,application/pdf"
                multiple
                className="hidden"
              />

              <div className="flex flex-col items-center space-y-4">
                <div className={`p-6 rounded-full transition-all duration-500 ${isDragOver
                  ? 'bg-gradient-to-br from-blue-100 to-indigo-100 scale-110 shadow-lg'
                  : 'bg-gradient-to-br from-gray-100 to-gray-200 hover:from-blue-50 hover:to-indigo-50 hover:scale-105'
                  }`}>
                  <Upload className={`h-12 w-12 transition-all duration-500 ${isDragOver ? 'text-blue-600 animate-bounce' : 'text-gray-400 hover:text-blue-500'
                    }`} />
                </div>

                <div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">
                    {isDragOver ? 'Release to upload' : 'Drop your files here'}
                  </h3>
                  <p className="text-gray-500 mb-4">
                    or click to browse from your computer
                  </p>
                  <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-3 rounded-full font-semibold shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
                    Select Files
                  </Button>
                </div>

                <div className="flex items-center space-x-4 text-sm text-gray-400">
                  <div className="flex items-center space-x-1">
                    <FileText className="h-4 w-4" />
                    <span>PDF</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <ImageIcon className="h-4 w-4" />
                    <span>PNG</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <ImageIcon className="h-4 w-4" />
                    <span>JPG</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <ImageIcon className="h-4 w-4" />
                    <span>JPEG</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {selectedFiles.length > 0 && (
          <Card className="mb-8 backdrop-blur-sm bg-white/80 border-0 shadow-2xl animate-fade-in-up relative z-10">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-blue-900 bg-clip-text text-transparent">
                  Selected Files ({selectedFiles.length})
                </h3>
                <div className="flex items-center space-x-3">
                  {isProcessing && (
                    <div className="flex items-center space-x-2 bg-blue-50 px-3 py-2 rounded-full">
                      <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                      <span className="text-sm font-medium text-blue-700">Processing...</span>
                    </div>
                  )}
                  <Button
                    onClick={clearAllFiles}
                    variant="outline"
                    size="sm"
                    className="text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300 rounded-full font-medium transition-all duration-300 hover:scale-105"
                  >
                    <X className="h-4 w-4 mr-1" />
                    Clear All
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {selectedFiles.map((fileData, index) => (
                  <div
                    key={fileData.id}
                    className="relative group bg-gradient-to-br from-white to-gray-50 border border-gray-200 rounded-xl p-4 hover:shadow-xl transition-all duration-300 transform hover:scale-105 animate-fade-in-up"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <button
                      onClick={() => removeFile(fileData.id)}
                      className="absolute -top-2 -right-2 bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-all duration-300 z-10 shadow-lg hover:scale-110"
                    >
                      <X className="h-4 w-4" />
                    </button>

                    <div className="flex items-center space-x-3">
                      <div className="flex-shrink-0">
                        {fileData.type === 'pdf' ? (
                          <div className="p-3 bg-gradient-to-br from-red-100 to-pink-100 rounded-xl shadow-md">
                            <FileText className="h-8 w-8 text-red-600" />
                          </div>
                        ) : (
                          <div className="p-3 bg-gradient-to-br from-green-100 to-emerald-100 rounded-xl shadow-md">
                            <ImageIcon className="h-8 w-8 text-green-600" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {fileData.file.name}
                        </p>
                        <p className="text-xs text-gray-500 font-medium">
                          {formatFileSize(fileData.file.size)}
                        </p>
                      </div>
                    </div>

                    <div className="absolute top-2 left-2">
                      <span className={`px-2 py-1 text-xs font-bold rounded-full ${fileData.type === 'pdf'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-green-100 text-green-700'
                        }`}>
                        {fileData.type.toUpperCase()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {preview && mergedFile && (
          <Card className="overflow-hidden backdrop-blur-sm bg-white/80 border-0 shadow-2xl animate-fade-in-up relative z-10">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-green-900 bg-clip-text text-transparent">
                  Merged Files Preview
                </h3>
                <Button
                  onClick={handleDownload}
                  className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white px-6 py-3 rounded-full font-semibold shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                  disabled={isProcessing}
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download PDF
                </Button>
              </div>

              <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-4 shadow-inner">
                <iframe
                  src={preview}
                  className="w-full h-[600px] border border-gray-300 rounded-xl shadow-lg"
                  title="Merged PDF Preview"
                />
              </div>

              <div className="mt-6 flex items-center justify-center space-x-6 text-sm">
                <div className="flex items-center space-x-2 bg-gray-100 px-3 py-2 rounded-full">
                  <FileText className="h-4 w-4 text-gray-600" />
                  <span className="font-medium text-gray-700">{mergedFile.name}</span>
                </div>
                <div className="flex items-center space-x-2 bg-blue-100 px-3 py-2 rounded-full">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span className="font-medium text-blue-700">{formatFileSize(mergedFile.size)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        
        <div className="mt-16 text-center text-gray-500 relative z-10">
          <div className="flex items-center justify-center space-x-2 mb-2">
            <div className="w-8 h-0.5 bg-gradient-to-r from-transparent to-gray-300"></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
            <div className="w-8 h-0.5 bg-gradient-to-l from-transparent to-gray-300"></div>
          </div>
          <p className="font-medium">&copy; 2025 File Merger. Built with Next.js and Tailwind CSS. All rights reserved.</p>
          <a
            href="https://aakashjain.netlify.app"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-500 hover:underline"
          >
            Made with ❤️ by Aakash Jain
          </a>
        </div>

      </div>
    </div>
  );
}