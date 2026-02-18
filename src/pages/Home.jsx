import React, { useState } from 'react';
import { Upload, FolderOpen, CheckCircle, XCircle, Loader } from 'lucide-react';

export default function Home() {
    const [files, setFiles] = useState([]);
    const [uploading, setUploading] = useState(false);
    const [uploadResults, setUploadResults] = useState([]);
    const [cloudinaryConfig, setCloudinaryConfig] = useState({
        cloudName: '',
        uploadPreset: ''
    });
    const [showConfig, setShowConfig] = useState(true);

    // Handle folder selection
    const handleFolderSelect = async (e) => {
        const selectedFiles = Array.from(e.target.files);

        // Filter only image files
        const imageFiles = selectedFiles.filter(file =>
            file.type.startsWith('image/')
        );

        // Group files by folder path and assign sequential numbers
        const folderGroups = {};

        imageFiles.forEach(file => {
            const relativePath = file.webkitRelativePath;
            const pathParts = relativePath.split('/');
            pathParts.shift(); // Remove root folder
            const folderPath = pathParts.slice(0, -1).join('/');
            const fileName = pathParts[pathParts.length - 1];

            if (!folderGroups[folderPath]) {
                folderGroups[folderPath] = [];
            }

            folderGroups[folderPath].push({
                file,
                folderPath,
                originalFileName: fileName,
                fullPath: relativePath
            });
        });

        // Assign sequential numbers to files within each folder
        const filesWithPaths = [];
        Object.keys(folderGroups).forEach(folderPath => {
            folderGroups[folderPath].forEach((fileData, index) => {
                // Get file extension
                const extension = fileData.originalFileName.substring(
                    fileData.originalFileName.lastIndexOf('.')
                );

                // Sequential number starting from 1
                const sequentialNumber = index + 1;
                const newFileName = `${sequentialNumber}${extension}`;

                filesWithPaths.push({
                    ...fileData,
                    fileName: newFileName,
                    fileNameWithoutExt: sequentialNumber.toString(),
                    sequentialNumber,
                    status: 'pending'
                });
            });
        });

        setFiles(filesWithPaths);
        setUploadResults([]);
    };

    // Upload files to Cloudinary
    const uploadToCloudinary = async () => {
        if (!cloudinaryConfig.cloudName || !cloudinaryConfig.uploadPreset) {
            alert('Please configure Cloudinary settings first');
            return;
        }

        setUploading(true);
        const results = [];

        for (let i = 0; i < files.length; i++) {
            const fileData = files[i];

            try {
                const formData = new FormData();
                formData.append('file', fileData.file);
                formData.append('upload_preset', cloudinaryConfig.uploadPreset);

                // Construct the public_id to preserve folder structure and filename
                const publicId = fileData.folderPath
                    ? `${fileData.folderPath}/${fileData.fileNameWithoutExt}`
                    : fileData.fileNameWithoutExt;

                formData.append('public_id', publicId);

                const response = await fetch(
                    `https://api.cloudinary.com/v1_1/${cloudinaryConfig.cloudName}/image/upload`,
                    {
                        method: 'POST',
                        body: formData
                    }
                );

                const data = await response.json();

                if (response.ok) {
                    results.push({
                        ...fileData,
                        status: 'success',
                        url: data.secure_url,
                        cloudinaryPublicId: data.public_id
                    });
                } else {
                    results.push({
                        ...fileData,
                        status: 'error',
                        error: data.error?.message || 'Upload failed'
                    });
                }
            } catch (error) {
                results.push({
                    ...fileData,
                    status: 'error',
                    error: error.message
                });
            }

            // Update progress
            setUploadResults([...results]);
        }

        setUploading(false);
    };

    // Configuration form
    if (showConfig) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
                <div className="max-w-2xl mx-auto">
                    <div className="bg-white rounded-2xl shadow-xl p-8">
                        <div className="text-center mb-8">
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-100 rounded-full mb-4">
                                <Upload className="w-8 h-8 text-indigo-600" />
                            </div>
                            <h1 className="text-3xl font-bold text-gray-900 mb-2">
                                Cloudinary Bulk Upload
                            </h1>
                            <p className="text-gray-600">
                                Configure your Cloudinary settings to get started
                            </p>
                        </div>

                        <div className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Cloud Name
                                </label>
                                <input
                                    type="text"
                                    value={cloudinaryConfig.cloudName}
                                    onChange={(e) => setCloudinaryConfig({
                                        ...cloudinaryConfig,
                                        cloudName: e.target.value
                                    })}
                                    placeholder="your-cloud-name"
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Upload Preset
                                </label>
                                <input
                                    type="text"
                                    value={cloudinaryConfig.uploadPreset}
                                    onChange={(e) => setCloudinaryConfig({
                                        ...cloudinaryConfig,
                                        uploadPreset: e.target.value
                                    })}
                                    placeholder="your-upload-preset"
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                />
                            </div>

                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                <p className="text-sm text-blue-800">
                                    <strong>Setup Instructions:</strong>
                                </p>
                                <ol className="text-sm text-blue-700 mt-2 space-y-1 list-decimal list-inside">
                                    <li>Go to your Cloudinary Dashboard</li>
                                    <li>Navigate to Settings → Upload → Upload presets</li>
                                    <li>Create a new unsigned upload preset</li>
                                    <li>Save the preset and copy the preset name</li>
                                    <li>Enter your Cloud Name and Upload Preset name here</li>
                                </ol>
                            </div>

                            <button
                                onClick={() => {
                                    if (cloudinaryConfig.cloudName && cloudinaryConfig.uploadPreset) {
                                        setShowConfig(false);
                                    } else {
                                        alert('Please fill in both fields');
                                    }
                                }}
                                className="w-full bg-indigo-600 text-white py-3 rounded-lg font-medium hover:bg-indigo-700 transition-colors"
                            >
                                Continue to Upload
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Main upload interface
    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
            <div className="max-w-6xl mx-auto">
                <div className="bg-white rounded-2xl shadow-xl p-8">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900 mb-2">
                                Cloudinary Bulk Upload
                            </h1>
                            <p className="text-gray-600">
                                Upload folders with preserved structure to Cloudinary (files renamed sequentially per folder)
                            </p>
                        </div>
                        <button
                            onClick={() => setShowConfig(true)}
                            className="px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                        >
                            Change Settings
                        </button>
                    </div>

                    {/* Upload Area */}
                    <div className="mb-8">
                        <label className="block">
                            <input
                                type="file"
                                webkitdirectory="true"
                                directory="true"
                                multiple
                                onChange={handleFolderSelect}
                                className="hidden"
                                disabled={uploading}
                            />
                            <div className="border-2 border-dashed border-gray-300 rounded-xl p-12 text-center cursor-pointer hover:border-indigo-500 hover:bg-indigo-50 transition-all">
                                <FolderOpen className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                                <p className="text-lg font-medium text-gray-700 mb-2">
                                    Click to select a folder
                                </p>
                                <p className="text-sm text-gray-500">
                                    All images in the folder and subfolders will be uploaded and renamed to 1, 2, 3, etc. per folder
                                </p>
                            </div>
                        </label>
                    </div>

                    {/* Selected Files */}
                    {files.length > 0 && (
                        <div className="mb-8">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-xl font-semibold text-gray-900">
                                    Selected Files ({files.length})
                                </h2>
                                {!uploading && uploadResults.length === 0 && (
                                    <button
                                        onClick={uploadToCloudinary}
                                        className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2"
                                    >
                                        <Upload className="w-5 h-5" />
                                        Bulk Upload
                                    </button>
                                )}
                            </div>

                            <div className="bg-gray-50 rounded-lg p-4 max-h-96 overflow-y-auto">
                                <div className="space-y-2">
                                    {files.map((fileData, index) => {
                                        const result = uploadResults.find(r => r.fullPath === fileData.fullPath);

                                        return (
                                            <div
                                                key={index}
                                                className="flex items-center justify-between bg-white p-3 rounded-lg"
                                            >
                                                <div className="flex-1">
                                                    <p className="font-medium text-gray-900 text-sm">
                                                        {fileData.originalFileName} → <span className="text-indigo-600">{fileData.fileName}</span>
                                                    </p>
                                                    <p className="text-xs text-gray-500">
                                                        {fileData.folderPath || 'Root folder'}
                                                    </p>
                                                    {result?.cloudinaryPublicId && (
                                                        <p className="text-xs text-green-600 mt-1">
                                                            ✓ Uploaded as: {result.cloudinaryPublicId}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="ml-4">
                                                    {!result && !uploading && (
                                                        <div className="w-6 h-6 rounded-full bg-gray-200" />
                                                    )}
                                                    {uploading && !result && (
                                                        <Loader className="w-6 h-6 text-indigo-600 animate-spin" />
                                                    )}
                                                    {result?.status === 'success' && (
                                                        <CheckCircle className="w-6 h-6 text-green-500" />
                                                    )}
                                                    {result?.status === 'error' && (
                                                        <XCircle className="w-6 h-6 text-red-500" />
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Upload Progress */}
                    {uploading && (
                        <div className="mb-8">
                            <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                                <div className="flex items-center gap-3">
                                    <Loader className="w-5 h-5 text-indigo-600 animate-spin" />
                                    <div className="flex-1">
                                        <p className="text-sm font-medium text-indigo-900">
                                            Uploading... {uploadResults.length} of {files.length}
                                        </p>
                                        <div className="w-full bg-indigo-200 rounded-full h-2 mt-2">
                                            <div
                                                className="bg-indigo-600 h-2 rounded-full transition-all"
                                                style={{ width: `${(uploadResults.length / files.length) * 100}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Results Summary */}
                    {uploadResults.length > 0 && !uploading && (
                        <div className="bg-gray-50 rounded-lg p-6">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">
                                Upload Complete
                            </h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                                    <p className="text-2xl font-bold text-green-700">
                                        {uploadResults.filter(r => r.status === 'success').length}
                                    </p>
                                    <p className="text-sm text-green-600">Successful</p>
                                </div>
                                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                                    <p className="text-2xl font-bold text-red-700">
                                        {uploadResults.filter(r => r.status === 'error').length}
                                    </p>
                                    <p className="text-sm text-red-600">Failed</p>
                                </div>
                            </div>

                            {uploadResults.some(r => r.status === 'error') && (
                                <div className="mt-4">
                                    <p className="text-sm font-medium text-gray-700 mb-2">Errors:</p>
                                    <div className="space-y-1">
                                        {uploadResults
                                            .filter(r => r.status === 'error')
                                            .map((result, idx) => (
                                                <p key={idx} className="text-xs text-red-600">
                                                    {result.fileName}: {result.error}
                                                </p>
                                            ))
                                        }
                                    </div>
                                </div>
                            )}

                            <button
                                onClick={() => {
                                    setFiles([]);
                                    setUploadResults([]);
                                }}
                                className="mt-4 w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                            >
                                Upload Another Folder
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}