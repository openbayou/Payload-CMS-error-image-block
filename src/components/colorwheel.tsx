'use client'

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useField } from '@payloadcms/ui';
import snowImg from '../app/(payload)/img/snow.png';
import eyeStrainImg from '../app/(payload)/img/square.png';
import wallpaperImg from '../app/(payload)/img/wallpaper.png';
import moonImg from '../app/(payload)/img/moon.png';
import patternImg from '../app/(payload)/img/pattern.png';
import sportsImg from '../app/(payload)/img/sports.png';
import fabricImg from '../app/(payload)/img/fabric.png';
import squaresImg from '../app/(payload)/img/squares.png';
import dotsImg from '../app/(payload)/img/dots.png';
import graniteImg from '../app/(payload)/img/granite.png';

const ColorPicker = ({ 
  size = 200, 
  initialColor = '#ff0000',
  onChange = () => {},
  showSwatches = true 
}: {
  size?: number;
  initialColor?: string;
  onChange?: (color: string) => void;
  showSwatches?: boolean;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hueCanvasRef = useRef<HTMLCanvasElement>(null);
  
  // Predefined color swatches
  const colorSwatches = [
    '#000000', '#ffffff', '#ff0000', '#ff8800', 
    '#ffff00', '#88ff00', '#0088ff', '#8800ff'
  ];

  // Convert HSL to RGB
  const hslToRgb = useCallback((h: number, s: number, l: number) => {
    h = h / 360;
    s = s / 100;
    l = l / 100;
    
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h * 6) % 2 - 1));
    const m = l - c / 2;
    
    let r, g, b;
    
    if (h < 1/6) [r, g, b] = [c, x, 0];
    else if (h < 2/6) [r, g, b] = [x, c, 0];
    else if (h < 3/6) [r, g, b] = [0, c, x];
    else if (h < 4/6) [r, g, b] = [0, x, c];
    else if (h < 5/6) [r, g, b] = [x, 0, c];
    else [r, g, b] = [c, 0, x];
    
    return [
      Math.round((r + m) * 255),
      Math.round((g + m) * 255),
      Math.round((b + m) * 255)
    ];
  }, []);

  // Convert RGB to Hex
  const rgbToHex = useCallback((r: number, g: number, b: number) => {
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }, []);

  // Convert Hex to HSL
  const hexToHsl = useCallback((hex: string): [number, number, number] => {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h: number = 0;
    let s: number = 0;
    let l: number = (max + min) / 2;

    if (max === min) {
      h = s = 0; // achromatic
    } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
        default: h = 0; break;
      }
      h /= 6;
    }

    return [h * 360, s * 100, l * 100];
  }, []);

  // Initialize state properly from initialColor
  const initHsl = hexToHsl(initialColor);
  const [selectedColor, setSelectedColor] = useState(initialColor);
  const [isDragging, setIsDragging] = useState(false);
  const [isDraggingHue, setIsDraggingHue] = useState(false);
  const [hue, setHue] = useState(initHsl[0]);
  const [saturation, setSaturation] = useState(initHsl[1]);
  const [lightness, setLightness] = useState(initHsl[2]);
  const [cursorPosition, setCursorPosition] = useState({ 
    x: (initHsl[1] / 100) * size, 
    y: ((100 - initHsl[2]) / 100) * size 
  });
  const [huePosition, setHuePosition] = useState((initHsl[0] / 360) * size);
  const [hexInput, setHexInput] = useState(initialColor);
  const [isTyping, setIsTyping] = useState(false);
  
  // Use ref to track internal updates and prevent infinite loops
  const isInternalUpdate = useRef(false);
  // Track if user is actively interacting with the color picker
  const isUserInteracting = useRef(false);
  // Track the last processed initial color
  const lastInitialColor = useRef(initialColor);
  // Track if component has been initialized
  const isInitialized = useRef(false);

  // Initialize component on mount only
  useEffect(() => {
    if (isInitialized.current) return; // Only initialize once
    
    isInitialized.current = true;
    isInternalUpdate.current = true; // Prevent onChange during initialization
    lastInitialColor.current = initialColor;
  }, []); // Only run on mount

  // Handle external color changes (but not during user interaction)
  useEffect(() => {
    if (initialColor !== lastInitialColor.current && !isUserInteracting.current && isInitialized.current) {
      isInternalUpdate.current = true;
      const [h, s, l] = hexToHsl(initialColor);
      setHue(h);
      setSaturation(s);
      setLightness(l);
      setHuePosition(h / 360 * size);
      setCursorPosition({ 
        x: s / 100 * size, 
        y: (100 - l) / 100 * size 
      });
      setHexInput(initialColor);
      setSelectedColor(initialColor);
      lastInitialColor.current = initialColor;
    }
  }, [initialColor, hexToHsl, size]);

  // Update selected color when HSL changes
  useEffect(() => {
    const [r, g, b] = hslToRgb(hue, saturation, lightness);
    const hexColor = rgbToHex(r, g, b);
    setSelectedColor(hexColor);
    // Only update hex input if user isn't typing
    if (!isTyping) {
      setHexInput(hexColor);
    }
    // Mark as internal update before calling onChange
    isInternalUpdate.current = true;
    onChange(hexColor);
  }, [hue, saturation, lightness, hslToRgb, rgbToHex, onChange, isTyping]);

  // Draw the saturation/lightness square
  const drawSaturationLightness = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    canvas.width = size;
    canvas.height = size;
    
    // Create base color from current hue
    const [baseR, baseG, baseB] = hslToRgb(hue, 100, 50);
    
    // Draw the gradient square
    const imageData = ctx.createImageData(size, size);
    
    for (let x = 0; x < size; x++) {
      for (let y = 0; y < size; y++) {
        const saturation = (x / size) * 100;
        const lightness = 100 - (y / size) * 100;
        const [r, g, b] = hslToRgb(hue, saturation, lightness);
        
        const index = (y * size + x) * 4;
        imageData.data[index] = r;
        imageData.data[index + 1] = g;
        imageData.data[index + 2] = b;
        imageData.data[index + 3] = 255;
      }
    }
    
    ctx.putImageData(imageData, 0, 0);
  }, [size, hue, hslToRgb]);

  // Draw the hue slider
  const drawHueSlider = useCallback(() => {
    const canvas = hueCanvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const sliderWidth = 20;
    const sliderHeight = size;
    
    canvas.width = sliderWidth;
    canvas.height = sliderHeight;
    
    const gradient = ctx.createLinearGradient(0, 0, 0, sliderHeight);
    for (let i = 0; i <= 360; i += 30) {
      gradient.addColorStop(i / 360, `hsl(${i}, 100%, 50%)`);
    }
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, sliderWidth, sliderHeight);
  }, [size]);

  // Handle mouse events for saturation/lightness square
  const getMousePosition = useCallback((e: MouseEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(size, e.clientX - rect.left)),
      y: Math.max(0, Math.min(size, e.clientY - rect.top))
    };
  }, [size]);

  const handleMouseDown = useCallback((e: MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    isUserInteracting.current = true;
    setIsDragging(true);
    const { x, y } = getMousePosition(e, canvas);
    setCursorPosition({ x, y });
    setSaturation((x / size) * 100);
    setLightness(100 - (y / size) * 100);
  }, [getMousePosition, size]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const { x, y } = getMousePosition(e, canvas);
    setCursorPosition({ x, y });
    setSaturation((x / size) * 100);
    setLightness(100 - (y / size) * 100);
  }, [isDragging, getMousePosition, size]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    // Add a small delay before allowing external updates again
    setTimeout(() => {
      isUserInteracting.current = false;
    }, 100);
  }, []);

  // Handle mouse events for hue slider
  const handleHueMouseDown = useCallback((e: MouseEvent) => {
    const canvas = hueCanvasRef.current;
    if (!canvas) return;
    
    isUserInteracting.current = true;
    setIsDraggingHue(true);
    const rect = canvas.getBoundingClientRect();
    const y = Math.max(0, Math.min(size, e.clientY - rect.top));
    setHuePosition(y);
    setHue((y / size) * 360);
  }, [size]);

  const handleHueMouseMove = useCallback((e: MouseEvent) => {
    if (!isDraggingHue) return;
    
    const canvas = hueCanvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const y = Math.max(0, Math.min(size, e.clientY - rect.top));
    setHuePosition(y);
    setHue((y / size) * 360);
  }, [isDraggingHue, size]);

  const handleHueMouseUp = useCallback(() => {
    setIsDraggingHue(false);
    // Add a small delay before allowing external updates again
    setTimeout(() => {
      isUserInteracting.current = false;
    }, 100);
  }, []);

  // Handle hex input changes
  const handleHexInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setHexInput(value);
    setIsTyping(true);
    isUserInteracting.current = true;
    
    // Validate hex color format
    if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
      const [h, s, l] = hexToHsl(value);
      setHue(h);
      setSaturation(s);
      setLightness(l);
      setHuePosition(h / 360 * size);
      setCursorPosition({ 
        x: s / 100 * size, 
        y: (100 - l) / 100 * size 
      });
    }
  }, [hexToHsl, size]);

  // Handle swatch selection
  const handleSwatchClick = useCallback((color: string) => {
    isUserInteracting.current = true;
    const [h, s, l] = hexToHsl(color);
    setHue(h);
    setSaturation(s);
    setLightness(l);
    setHexInput(color);
    setHuePosition(h / 360 * size);
    setCursorPosition({ 
      x: s / 100 * size, 
      y: (100 - l) / 100 * size 
    });
    // Allow external updates after a short delay
    setTimeout(() => {
      isUserInteracting.current = false;
    }, 100);
  }, [hexToHsl, size]);

  // Set up event listeners
  useEffect(() => {
    const canvas = canvasRef.current;
    const hueCanvas = hueCanvasRef.current;
    
    if (canvas) {
      canvas.addEventListener('mousedown', handleMouseDown);
      canvas.addEventListener('mousemove', handleMouseMove);
      canvas.addEventListener('mouseup', handleMouseUp);
      canvas.addEventListener('mouseleave', handleMouseUp);
    }
    
    if (hueCanvas) {
      hueCanvas.addEventListener('mousedown', handleHueMouseDown);
      hueCanvas.addEventListener('mousemove', handleHueMouseMove);
      hueCanvas.addEventListener('mouseup', handleHueMouseUp);
      hueCanvas.addEventListener('mouseleave', handleHueMouseUp);
    }
    
    return () => {
      if (canvas) {
        canvas.removeEventListener('mousedown', handleMouseDown);
        canvas.removeEventListener('mousemove', handleMouseMove);
        canvas.removeEventListener('mouseup', handleMouseUp);
        canvas.removeEventListener('mouseleave', handleMouseUp);
      }
      if (hueCanvas) {
        hueCanvas.removeEventListener('mousedown', handleHueMouseDown);
        hueCanvas.removeEventListener('mousemove', handleHueMouseMove);
        hueCanvas.removeEventListener('mouseup', handleHueMouseUp);
        hueCanvas.removeEventListener('mouseleave', handleHueMouseUp);
      }
    };
  }, [handleMouseDown, handleMouseMove, handleMouseUp, handleHueMouseDown, handleHueMouseMove, handleHueMouseUp]);

  // Draw canvases when dependencies change
  useEffect(() => {
    drawSaturationLightness();
  }, [drawSaturationLightness]);

  useEffect(() => {
    drawHueSlider();
  }, [drawHueSlider]);

  return (
    <>
      <div className="color-top">
        {/* Saturation/Lightness Square */}
        <div className="square">
          <canvas
            ref={canvasRef}
          />
          {/* Cursor */}
          <div className="pointer"
            style={{
              left: cursorPosition.x,
              top: cursorPosition.y
            }}
          />
        </div>
        
        {/* Hue Slider */}
        <div className="slider">
          <canvas
            ref={hueCanvasRef}
          />
          {/* Hue Cursor */}
          <div className='cursor'
            style={{
              top: huePosition
            }}
          />
        </div>
      </div>
      
      {/* Color Swatches */}
      {showSwatches && (
        <div className="color-bottom">
          {colorSwatches.map((color, index) => (
            <button
              key={index}
              className="color-box"
              type="button"
              style={{backgroundColor: color as string}}
              onMouseEnter={(e) => {
                const target = e.target as HTMLElement;
                target.style.transform = 'scale(1.1)';
              }}
              onMouseLeave={(e) => {
                const target = e.target as HTMLElement;
                target.style.transform = 'scale(1)';
              }}
              onClick={() => handleSwatchClick(color)}
              title={color}
            />
          ))}
        </div>
      )}
    </>
  );
};

// Simple factory function to create different color picker instances
const createColorPickerField = (targetFieldName: string) => {
  const ColorPickerField = () => {
    const [showPicker, setShowPicker] = useState(false);
    
    // Connect to the specific target field
    const { value: targetValue, setValue: setTargetValue } = useField<string>({ 
      path: targetFieldName 
    });

    const handleColorChange = useCallback((color: string) => {
      setTargetValue(color);
    }, [setTargetValue]);

    const togglePicker = useCallback(() => {
      setShowPicker(prev => !prev);
    }, []);

    // Safely get the color value with fallback
    const currentColor = typeof targetValue === 'string' ? targetValue : '#ffffff';

    return (
      <div className="color-picker-wrapper">
        {/* Color Picker Button with Preview */}
        <div className="color-picker-contain">
          {/* Color Preview Box */}
          <div
            className="color-preview"
            style={{
              backgroundColor: currentColor,
            }}
            onClick={togglePicker}
            title="Click to open color picker"
          />
          
          {/* Color Picker Button */}
          <button
            type="button"
            className="open-wheel"
            onClick={togglePicker}
          >
            Set Color
          </button>
        </div>

        {/* Color Picker Dropdown */}
        {showPicker && (
          <div
            className="color-picker-dropdown"
          >
            <ColorPicker
              size={200}
              initialColor={currentColor}
              onChange={handleColorChange}
              showSwatches={true}
            />
          </div>
        )}
      </div>
    );
  };
  
  return ColorPickerField;
};

// Color Preview Component with Pattern Support
const ColorPreviewField = () => {
  // Get the values from both color fields and pattern field
  const { value: topColor } = useField<string>({ 
    path: 'website_settings.website_color_top' 
  });
  const { value: bottomColor } = useField<string>({ 
    path: 'website_settings.website_color_bottom' 
  });
  const { value: pattern } = useField<string>({ 
    path: 'website_settings.website_color_pattern' 
  });

  // Clean up the color values (remove backticks if present)
  const cleanColor = (color: string) => {
    if (typeof color === 'string') {
      return color.replace(/`/g, '');
    }
    return color;
  };

  const topColorClean = cleanColor(topColor) || '#48a9e4';
  const bottomColorClean = cleanColor(bottomColor) || '#0779bf';
  const patternValue = pattern || 'none';

  // Map pattern values to image URLs
  const getPatternImage = (patternValue: string) => {
    if (patternValue === 'none') return null;
    
    // Map pattern values to their corresponding imported images
    const patternMap: { [key: string]: string } = {
      'snow': snowImg.src,
      'eye_strain': eyeStrainImg.src,
      'wallpaper': wallpaperImg.src,
      'moon': moonImg.src,
      'pattern': patternImg.src,
      'sports': sportsImg.src,
      'fabric': fabricImg.src,
      'squares': squaresImg.src,
      'dots': dotsImg.src,
      'granite': graniteImg.src
    };

    return patternMap[patternValue] || null;
  };

  // Generate the CSS background with all vendor prefixes
  const gradientStyle = {
    backgroundImage: `
      -moz-linear-gradient(top, ${topColorClean} 0%, ${bottomColorClean} 100%),
      -ms-linear-gradient(top, ${topColorClean} 0%, ${bottomColorClean} 100%),
      -o-linear-gradient(top, ${topColorClean} 0%, ${bottomColorClean} 100%),
      -webkit-gradient(linear, left top, left bottom, color-stop(0, ${topColorClean}), color-stop(1, ${bottomColorClean})),
      -webkit-linear-gradient(top, ${topColorClean} 0%, ${bottomColorClean} 100%),
      linear-gradient(to bottom, ${topColorClean} 0%, ${bottomColorClean} 100%)
    `.replace(/\s+/g, ' ').trim(),
    // Fallback for older browsers
    background: `linear-gradient(to bottom, ${topColorClean} 0%, ${bottomColorClean} 100%)`
  };

  // Get the pattern image filename
  const patternImage = getPatternImage(patternValue);

  return (
    <div className="field-type color-preview-wrapper">
        <label className="field-label">
          Preview
        </label>
        
        {/* Preview Box */}
        <div
          className="gradient-preview"
          style={{
            ...gradientStyle,
          }}
        >
          {/* Pattern overlay */}
          {patternImage && (
            <div className='bg-pattern'
              style={{
                backgroundImage: `url('${patternImage}')`,
              }}
            />
          )}
        </div>
      </div>
  );
};

// Export individual color picker instances for each field
export const ColorPickerFieldBorder = createColorPickerField('website_settings.website_border-color');
export const ColorPickerFieldTop = createColorPickerField('website_settings.website_color_top');
export const ColorPickerFieldBottom = createColorPickerField('website_settings.website_color_bottom');

// Export the new preview component
export const ColorPickerFieldPreview = ColorPreviewField;

// Default export for the border color (backward compatibility)
export default ColorPickerFieldBorder;