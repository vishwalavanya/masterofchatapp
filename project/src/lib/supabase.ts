import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://mfbnotbpmmvisvicclji.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1mYm5vdGJwbW12aXN2aWNjbGppIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI0MTcwNDEsImV4cCI6MjA2Nzk5MzA0MX0.JSJs-U570W56r0qfuwXY6kfhgXMwJrbb7FwbmXF_QJA'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Upload image to Supabase Storage with proper error handling
export async function uploadImageToSupabase(file: File, fileName: string): Promise<string> {
  try {
    console.log('🔄 Starting upload:', fileName, 'Size:', file.size);
    
    // Check file size (50MB limit)
    if (file.size > 50 * 1024 * 1024) {
      throw new Error('File size must be less than 50MB');
    }

    // Upload file to chat-images bucket with public access
    const { data, error } = await supabase.storage
      .from('chat-images')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: true, // Allow overwriting if file exists
        contentType: file.type
      })

    if (error) {
      console.error('❌ Upload error:', error)
      
      // Handle specific RLS errors
      if (error.message.includes('row-level security') || error.message.includes('RLS')) {
        throw new Error('Storage permission denied. Please check bucket policies.')
      }
      
      if (error.message.includes('duplicate') || error.message.includes('already exists')) {
        // File exists, try to get its URL
        console.log('📁 File already exists, getting URL...')
      } else {
        throw new Error(`Upload failed: ${error.message}`)
      }
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('chat-images')
      .getPublicUrl(fileName)

    if (!urlData?.publicUrl) {
      throw new Error('Failed to get public URL')
    }

    console.log('✅ Upload successful:', urlData.publicUrl)
    return urlData.publicUrl
    
  } catch (error) {
    console.error('💥 Error uploading to Supabase:', error)
    throw error
  }
}

// Upload video to Supabase Storage
export async function uploadVideoToSupabase(file: File, fileName: string): Promise<string> {
  try {
    console.log('🎥 Starting video upload:', fileName, 'Size:', file.size);

    if (file.size > 100 * 1024 * 1024) {
      throw new Error('Video size must be less than 100MB');
    }

    const { data, error } = await supabase.storage
      .from('chat-images')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: true,
        contentType: file.type
      });

    if (error) {
      console.error('❌ Video upload error:', error);

      if (error.message.includes('row-level security') || error.message.includes('RLS')) {
        throw new Error('Storage permission denied. Please check bucket policies.');
      }

      if (error.message.includes('duplicate') || error.message.includes('already exists')) {
        console.log('📁 Video already exists, getting URL...');
      } else {
        throw new Error(`Upload failed: ${error.message}`);
      }
    }

    const { data: urlData } = supabase.storage
      .from('chat-images')
      .getPublicUrl(fileName);

    if (!urlData?.publicUrl) {
      throw new Error('Failed to get public URL');
    }

    console.log('✅ Video upload successful:', urlData.publicUrl);
    return urlData.publicUrl;

  } catch (error) {
    console.error('💥 Error uploading video to Supabase:', error);
    throw error;
  }
}

// Upload file (PDF, PPT, DOCX, etc.) to Supabase Storage
export async function uploadFileToSupabase(file: File, fileName: string): Promise<string> {
  try {
    console.log('📄 Starting file upload:', fileName, 'Size:', file.size);

    if (file.size > 50 * 1024 * 1024) {
      throw new Error('File size must be less than 50MB');
    }

    const { data, error } = await supabase.storage
      .from('chat-images')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: true,
        contentType: file.type
      });

    if (error) {
      console.error('❌ File upload error:', error);

      if (error.message.includes('row-level security') || error.message.includes('RLS')) {
        throw new Error('Storage permission denied. Please check bucket policies.');
      }

      if (error.message.includes('duplicate') || error.message.includes('already exists')) {
        console.log('📁 File already exists, getting URL...');
      } else {
        throw new Error(`Upload failed: ${error.message}`);
      }
    }

    const { data: urlData } = supabase.storage
      .from('chat-images')
      .getPublicUrl(fileName);

    if (!urlData?.publicUrl) {
      throw new Error('Failed to get public URL');
    }

    console.log('✅ File upload successful:', urlData.publicUrl);
    return urlData.publicUrl;

  } catch (error) {
    console.error('💥 Error uploading file to Supabase:', error);
    throw error;
  }
}

// Download image from URL
export async function downloadImage(url: string, fileName: string) {
  try {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error('Failed to fetch image')
    }

    const blob = await response.blob()

    // Create download link
    const downloadUrl = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    // Clean up
    window.URL.revokeObjectURL(downloadUrl)
    console.log('📥 Download completed:', fileName)

  } catch (error) {
    console.error('❌ Download failed:', error)
    throw new Error('Failed to download image')
  }
}

// Download video from URL
export async function downloadVideo(url: string, fileName: string) {
  try {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error('Failed to fetch video')
    }

    const blob = await response.blob()

    const downloadUrl = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    window.URL.revokeObjectURL(downloadUrl)
    console.log('📥 Video download completed:', fileName)

  } catch (error) {
    console.error('❌ Video download failed:', error)
    throw new Error('Failed to download video')
  }
}

// Download file from URL
export async function downloadFile(url: string, fileName: string) {
  try {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error('Failed to fetch file')
    }

    const blob = await response.blob()

    const downloadUrl = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    window.URL.revokeObjectURL(downloadUrl)
    console.log('📥 File download completed:', fileName)

  } catch (error) {
    console.error('❌ File download failed:', error)
    throw new Error('Failed to download file')
  }
}