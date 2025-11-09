import React, { useRef, useState } from 'react';

interface RichTextEditorProps {
  value: string;
  onChange: (content: string) => void;
  readOnly?: boolean;
  onSelectionChange?: (range: any, selection: string) => void;
  onCursorChange?: (index: number) => void;
}

const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  readOnly = false,
  onSelectionChange,
  onCursorChange
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fontSize, setFontSize] = useState('16');
  const [fontFamily, setFontFamily] = useState('Arial');
  const [selectedImage, setSelectedImage] = useState<HTMLImageElement | null>(null);

  const handleContentChange = () => {
    if (editorRef.current) {
      const newContent = editorRef.current.innerHTML;
      onChange(newContent);
    }
  };

  const execCommand = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    handleContentChange();
  };

  const handleFontSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const size = e.target.value;
    setFontSize(size);
    execCommand('fontSize', '7');
    // Wrap the font tag with a span to apply custom size
    const fontElements = document.getElementsByTagName('font');
    for (let i = 0; i < fontElements.length; i++) {
      const fontElement = fontElements[i] as HTMLFontElement;
      if (fontElement.size === '7') {
        fontElement.removeAttribute('size');
        (fontElement as HTMLElement).style.fontSize = size + 'px';
      }
    }
  };

  const handleFontFamilyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const family = e.target.value;
    setFontFamily(family);
    execCommand('fontName', family);
  };

  const handleImageUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      alert('Please upload a valid image file (JPG, PNG, or GIF)');
      e.target.value = '';
      return;
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      alert('Image size must be less than 5MB');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const imageUrl = event.target?.result as string;
      if (imageUrl) {
        // Focus the editor first
        editorRef.current?.focus();
        
        // Insert the image
        const img = document.createElement('img');
        img.src = imageUrl;
        img.style.maxWidth = '100%';
        img.style.height = 'auto';
        img.style.display = 'block';
        img.style.margin = '10px 0';
        
        // Add a line break after image to ensure text goes below
        const br = document.createElement('br');
        
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          range.deleteContents();
          range.insertNode(img);
          range.insertNode(br);
          
          // Move cursor after the line break
          range.setStartAfter(br);
          range.setEndAfter(br);
          selection.removeAllRanges();
          selection.addRange(range);
        } else if (editorRef.current) {
          editorRef.current.appendChild(img);
          editorRef.current.appendChild(br);
        }
        
        handleContentChange();
      }
      
      // Reset file input
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  };

  const insertImageFromUrl = () => {
    const url = prompt('Enter image URL:');
    if (url) {
      execCommand('insertImage', url);
    }
  };

  const handleEditorClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    
    // Check if clicked on an image
    if (target.tagName === 'IMG') {
      const img = target as HTMLImageElement;
      setSelectedImage(img);
      makeImageResizable(img);
    } else if (!target.closest('.image-resize-handle')) {
      // Deselect image if clicked elsewhere (but not on resize handles)
      if (selectedImage) {
        removeResizeHandles(selectedImage);
        setSelectedImage(null);
      }
    }
  };

  const makeImageResizable = (img: HTMLImageElement) => {
    // Remove any existing handles first
    removeResizeHandles(img);
    
    // Wrap image in a container
    const wrapper = document.createElement('div');
    wrapper.className = 'image-wrapper';
    wrapper.style.cssText = `
      display: inline-block;
      position: relative;
      max-width: 100%;
    `;
    
    img.parentNode?.insertBefore(wrapper, img);
    wrapper.appendChild(img);
    
    // Add resize handles
    const positions = ['nw', 'ne', 'sw', 'se'];
    positions.forEach(pos => {
      const handle = document.createElement('div');
      handle.className = `image-resize-handle handle-${pos}`;
      handle.style.cssText = `
        position: absolute;
        width: 12px;
        height: 12px;
        background: #3B82F6;
        border: 2px solid white;
        border-radius: 50%;
        cursor: ${pos === 'nw' || pos === 'se' ? 'nwse-resize' : 'nesw-resize'};
        z-index: 1000;
      `;
      
      // Position the handles
      if (pos.includes('n')) handle.style.top = '-6px';
      if (pos.includes('s')) handle.style.bottom = '-6px';
      if (pos.includes('w')) handle.style.left = '-6px';
      if (pos.includes('e')) handle.style.right = '-6px';
      
      // Add drag functionality
      handle.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        const startX = e.clientX;
        const startY = e.clientY;
        const startWidth = img.width;
        const startHeight = img.height;
        const aspectRatio = startWidth / startHeight;
        
        const onMouseMove = (moveEvent: MouseEvent) => {
          const deltaX = moveEvent.clientX - startX;
          const deltaY = moveEvent.clientY - startY;
          
          let newWidth = startWidth;
          
          // Calculate new width based on handle position
          if (pos.includes('e')) {
            newWidth = startWidth + deltaX;
          } else if (pos.includes('w')) {
            newWidth = startWidth - deltaX;
          }
          
          // Enforce minimum and maximum sizes
          newWidth = Math.max(50, Math.min(newWidth, editorRef.current?.clientWidth || 800));
          
          // Maintain aspect ratio
          const newHeight = newWidth / aspectRatio;
          
          img.style.width = newWidth + 'px';
          img.style.height = newHeight + 'px';
        };
        
        const onMouseUp = () => {
          document.removeEventListener('mousemove', onMouseMove);
          document.removeEventListener('mouseup', onMouseUp);
          handleContentChange();
        };
        
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
      });
      
      wrapper.appendChild(handle);
    });
    
    // Add border to wrapper
    wrapper.style.outline = '3px solid #3B82F6';
  };

  const removeResizeHandles = (img: HTMLImageElement) => {
    const wrapper = img.parentElement;
    if (wrapper && wrapper.className === 'image-wrapper') {
      wrapper.style.outline = 'none';
      const handles = wrapper.querySelectorAll('.image-resize-handle');
      handles.forEach(handle => handle.remove());
      
      // Unwrap the image
      wrapper.parentNode?.insertBefore(img, wrapper);
      wrapper.remove();
    }
  };

  const resizeImage = (scale: number) => {
    if (!selectedImage) return;
    
    const currentWidth = selectedImage.width || selectedImage.naturalWidth;
    const newWidth = currentWidth * scale;
    
    selectedImage.style.width = newWidth + 'px';
    selectedImage.style.height = 'auto';
    handleContentChange();
  };

  const alignImage = (alignment: 'left' | 'center' | 'right') => {
    if (!selectedImage) return;
    
    const wrapper = selectedImage.parentElement;
    const target = wrapper?.className === 'image-wrapper' ? wrapper : selectedImage;
    
    if (alignment === 'left') {
      target.style.display = 'block';
      target.style.marginLeft = '0';
      target.style.marginRight = 'auto';
      target.style.float = 'none';
    } else if (alignment === 'center') {
      target.style.display = 'block';
      target.style.marginLeft = 'auto';
      target.style.marginRight = 'auto';
      target.style.float = 'none';
    } else if (alignment === 'right') {
      target.style.display = 'block';
      target.style.marginLeft = 'auto';
      target.style.marginRight = '0';
      target.style.float = 'none';
    }
    
    handleContentChange();
  };

  const deleteImage = () => {
    if (!selectedImage) return;
    
    removeResizeHandles(selectedImage);
    selectedImage.remove();
    setSelectedImage(null);
    handleContentChange();
  };

  return (
    <div className="rich-editor-container">
      {!readOnly && (
        <div className="custom-toolbar">
          {/* Font Size */}
          <select
            value={fontSize}
            onChange={handleFontSizeChange}
            className="toolbar-select"
            title="Font Size"
          >
            <option value="8">8px</option>
            <option value="10">10px</option>
            <option value="12">12px</option>
            <option value="14">14px</option>
            <option value="16">16px</option>
            <option value="18">18px</option>
            <option value="20">20px</option>
            <option value="24">24px</option>
            <option value="28">28px</option>
            <option value="32">32px</option>
            <option value="36">36px</option>
            <option value="48">48px</option>
          </select>

          {/* Font Family */}
          <select
            value={fontFamily}
            onChange={handleFontFamilyChange}
            className="toolbar-select"
            title="Font Family"
          >
            <option value="Arial">Arial</option>
            <option value="Georgia">Georgia</option>
            <option value="Times New Roman">Times New Roman</option>
            <option value="Courier New">Courier New</option>
            <option value="Verdana">Verdana</option>
            <option value="Helvetica">Helvetica</option>
            <option value="Comic Sans MS">Comic Sans MS</option>
          </select>

          <div className="toolbar-divider"></div>

          {/* Text Formatting */}
          <button onClick={() => execCommand('bold')} className="toolbar-btn" title="Bold">
            <strong>B</strong>
          </button>
          <button onClick={() => execCommand('italic')} className="toolbar-btn" title="Italic">
            <em>I</em>
          </button>
          <button onClick={() => execCommand('underline')} className="toolbar-btn" title="Underline">
            <u>U</u>
          </button>
          <button onClick={() => execCommand('strikeThrough')} className="toolbar-btn" title="Strike">
            <s>S</s>
          </button>

          <div className="toolbar-divider"></div>

          {/* Lists */}
          <button onClick={() => execCommand('insertUnorderedList')} className="toolbar-btn" title="Bullet List">
            • List
          </button>
          <button onClick={() => execCommand('insertOrderedList')} className="toolbar-btn" title="Numbered List">
            1. List
          </button>

          <div className="toolbar-divider"></div>

          {/* Alignment */}
          <button onClick={() => execCommand('justifyLeft')} className="toolbar-btn" title="Align Left">
            ⬅
          </button>
          <button onClick={() => execCommand('justifyCenter')} className="toolbar-btn" title="Align Center">
            ⬌
          </button>
          <button onClick={() => execCommand('justifyRight')} className="toolbar-btn" title="Align Right">
            ➡
          </button>

          <div className="toolbar-divider"></div>

          {/* Image Upload */}
          <button onClick={handleImageUpload} className="toolbar-btn toolbar-btn-primary" title="Upload Image">
            📷 Upload
          </button>
          <button onClick={insertImageFromUrl} className="toolbar-btn" title="Image from URL">
            🔗 URL
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />

          {/* Image Resize & Delete Controls */}
          {selectedImage && (
            <>
              <div className="toolbar-divider"></div>
              <button onClick={() => resizeImage(1.2)} className="toolbar-btn" title="Increase Image Size">
                🔍+ Bigger
              </button>
              <button onClick={() => resizeImage(0.8)} className="toolbar-btn" title="Decrease Image Size">
                🔍- Smaller
              </button>
              <div className="toolbar-divider"></div>
              <button onClick={() => alignImage('left')} className="toolbar-btn" title="Align Image Left">
                ⬅ Left
              </button>
              <button onClick={() => alignImage('center')} className="toolbar-btn" title="Center Image">
                ⬌ Center
              </button>
              <button onClick={() => alignImage('right')} className="toolbar-btn" title="Align Image Right">
                ➡ Right
              </button>
              <div className="toolbar-divider"></div>
              <button onClick={deleteImage} className="toolbar-btn toolbar-btn-danger" title="Delete Image">
                🗑️ Delete
              </button>
            </>
          )}

          <div className="toolbar-divider"></div>

          {/* Link */}
          <button onClick={() => {
            const url = prompt('Enter URL:');
            if (url) execCommand('createLink', url);
          }} className="toolbar-btn" title="Insert Link">
            🔗 Link
          </button>

          {/* Clear Formatting */}
          <button onClick={() => execCommand('removeFormat')} className="toolbar-btn" title="Clear Formatting">
            ✖ Clear
          </button>
        </div>
      )}

      <div
        ref={editorRef}
        contentEditable={!readOnly}
        onInput={handleContentChange}
        onClick={handleEditorClick}
        dangerouslySetInnerHTML={{ __html: value }}
        className={`editor-area ${readOnly ? 'read-only' : ''}`}
      />

      <style>{`
        .rich-editor-container {
          border: 1px solid #d1d5db;
          border-radius: 8px;
          background: white;
          height: 100%;
          display: flex;
          flex-direction: column;
        }

        .custom-toolbar {
          display: flex;
          flex-wrap: wrap;
          gap: 5px;
          padding: 10px;
          background-color: #f9fafb;
          border-bottom: 1px solid #d1d5db;
          border-radius: 8px 8px 0 0;
          align-items: center;
        }

        .toolbar-select {
          padding: 6px 10px;
          border: 1px solid #d1d5db;
          border-radius: 4px;
          background: white;
          font-size: 14px;
          cursor: pointer;
          min-width: 100px;
        }

        .toolbar-select:hover {
          border-color: #3B82F6;
        }

        .toolbar-select:focus {
          outline: none;
          border-color: #3B82F6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        .toolbar-btn {
          padding: 6px 12px;
          border: 1px solid #d1d5db;
          border-radius: 4px;
          background: white;
          cursor: pointer;
          font-size: 14px;
          transition: all 0.2s;
        }

        .toolbar-btn:hover {
          background: #EFF6FF;
          border-color: #3B82F6;
        }

        .toolbar-btn:active {
          transform: scale(0.95);
        }

        .toolbar-btn-primary {
          background: #3B82F6;
          color: white;
          border-color: #3B82F6;
        }

        .toolbar-btn-primary:hover {
          background: #2563EB;
        }

        .toolbar-btn-danger {
          background: #EF4444;
          color: white;
          border-color: #EF4444;
        }

        .toolbar-btn-danger:hover {
          background: #DC2626;
        }

        .toolbar-divider {
          width: 1px;
          height: 24px;
          background: #d1d5db;
          margin: 0 5px;
        }

        .editor-area {
          flex: 1;
          padding: 20px;
          overflow-y: auto;
          min-height: 400px;
          font-size: 16px;
          line-height: 1.6;
          outline: none;
        }

        .editor-area.read-only {
          background-color: #f9fafb;
          cursor: default;
        }

        .editor-area img {
          max-width: 100%;
          height: auto;
          border-radius: 4px;
          margin: 10px 0;
          cursor: pointer;
          transition: all 0.2s;
          display: block;
        }

        .editor-area img:hover {
          opacity: 0.9;
        }

        .image-wrapper {
          display: block;
          position: relative;
          user-select: none;
          max-width: 100%;
          margin: 10px 0;
        }

        .image-wrapper img {
          margin: 0;
        }

        .image-resize-handle {
          transition: transform 0.2s;
        }

        .image-resize-handle:hover {
          transform: scale(1.3);
          background: #2563EB !important;
        }

        .editor-area::-webkit-scrollbar {
          width: 8px;
        }

        .editor-area::-webkit-scrollbar-track {
          background: #f1f1f1;
        }

        .editor-area::-webkit-scrollbar-thumb {
          background: #888;
          border-radius: 4px;
        }

        .editor-area::-webkit-scrollbar-thumb:hover {
          background: #555;
        }
      `}</style>
    </div>
  );
};

export default RichTextEditor;
