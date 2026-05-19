"""
Audio parser with transcription support
"""

from typing import Dict, List, Optional
from .base import BaseParser, ParsedContent


class AudioParser(BaseParser):
    """Audio parser with transcription"""
    
    def parse(self, file_path: str) -> ParsedContent:
        """Parse an audio file"""
        with open(file_path, 'rb') as f:
            content = f.read()
        return self.parse_bytes(content, file_path)
    
    def parse_bytes(self, content: bytes, filename: str = "audio.mp3") -> ParsedContent:
        """Parse audio content from bytes"""
        # Extract text using transcription
        text = self._transcribe_audio(content, filename)
        
        # Extract metadata
        metadata = self._extract_metadata(content, filename)
        
        # Chunk the text
        chunks = self.chunk_text(text) if text else []
        
        return ParsedContent(
            title=filename.split('/')[-1].split('\\')[-1],
            content_type="audio",
            text=text,
            metadata=metadata,
            chunks=chunks
        )
    
    def _transcribe_audio(self, content: bytes, filename: str) -> str:
        """Transcribe audio to text"""
        try:
            # Try using OpenAI Whisper API
            import openai
            from ..core.config import settings
            
            if settings.OPENAI_API_KEY:
                client = openai.OpenAI(api_key=settings.OPENAI_API_KEY)
                
                # Save audio to temporary file
                import tempfile
                import os
                
                ext = filename.split('.')[-1] if '.' in filename else 'mp3'
                with tempfile.NamedTemporaryFile(delete=False, suffix=f'.{ext}') as tmp:
                    tmp.write(content)
                    tmp_path = tmp.name
                
                try:
                    with open(tmp_path, 'rb') as audio_file:
                        response = client.audio.transcriptions.create(
                            model="whisper-1",
                            file=audio_file,
                            response_format="text"
                        )
                    return response
                finally:
                    os.unlink(tmp_path)
            else:
                print("OpenAI API key not configured for Whisper")
                return ""
                
        except ImportError:
            print("OpenAI library not available")
            return ""
        except Exception as e:
            print(f"Transcription failed: {e}")
            return ""
    
    def _extract_metadata(self, content: bytes, filename: str) -> Dict:
        """Extract audio metadata"""
        metadata = {
            'filename': filename,
            'format': filename.split('.')[-1].lower() if '.' in filename else 'unknown',
            'size_bytes': len(content),
        }
        
        try:
            # Try using mutagen for audio metadata
            from mutagen import File
            import io
            
            audio_file = File(io.BytesIO(content))
            
            if audio_file:
                metadata.update({
                    'duration': audio_file.info.length if hasattr(audio_file.info, 'length') else None,
                    'bitrate': audio_file.info.bitrate if hasattr(audio_file.info, 'bitrate') else None,
                    'sample_rate': audio_file.info.sample_rate if hasattr(audio_file.info, 'sample_rate') else None,
                    'channels': audio_file.info.channels if hasattr(audio_file.info, 'channels') else None,
                })
                
                # Extract tags
                if audio_file.tags:
                    metadata['tags'] = {
                        'title': str(audio_file.tags.get('TIT2', '')),
                        'artist': str(audio_file.tags.get('TPE1', '')),
                        'album': str(audio_file.tags.get('TALB', '')),
                    }
            
        except ImportError:
            print("mutagen not available for audio metadata")
        except Exception as e:
            print(f"Audio metadata extraction failed: {e}")
        
        return metadata
    
    def extract_speech_segments(self, content: bytes) -> List[Dict]:
        """Extract speech segments with timestamps (placeholder)"""
        # This would use a speech segmentation model
        return []
