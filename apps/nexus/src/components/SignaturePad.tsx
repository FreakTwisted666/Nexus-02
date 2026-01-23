/**
 * NEXUS Driver App - Signature Pad Component
 *
 * A touch-enabled signature capture component using SVG
 *
 * @module src/components/SignaturePad
 */

import React, { useRef, useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Svg, Path, G, Line } from 'react-native-svg';
import { PenTool, Trash2 } from 'lucide-react-native';

export interface SignaturePadProps {
  onSignatureChange?: (hasSignature: boolean) => void;
  onSignatureCapture?: (signatureData: string) => void;
  penColor?: string;
  penWidth?: number;
  height?: number;
}

interface Point {
  x: number;
  y: number;
}

interface SignaturePath {
  points: Point[];
}

/**
 * Signature Pad Component
 *
 * @param onSignatureChange - Callback when signature changes
 * @param onSignatureCapture - Callback when signature is captured
 * @param penColor - Color of the signature stroke
 * @param penWidth - Width of the signature stroke
 * @param height - Height of the signature pad
 * @returns JSX component
 */
export function SignaturePad({
  onSignatureChange,
  onSignatureCapture,
  penColor = '#000000',
  penWidth = 3,
  height = 160,
}: SignaturePadProps) {
  const [paths, setPaths] = useState<SignaturePath[]>([]);
  const [currentPath, setCurrentPath] = useState<Point[]>([]);
  const [hasSignature, setHasSignature] = useState<boolean>(false);
  const isDrawing = useRef<boolean>(false);

  /**
   * Handle touch start
   */
  const handleTouchStart = (event: any) => {
    isDrawing.current = true;
    const { locationX, locationY } = event.nativeEvent;
    setCurrentPath([{ x: locationX, y: locationY }]);
  };

  /**
   * Handle touch move
   */
  const handleTouchMove = (event: any) => {
    if (!isDrawing.current) return;

    const { locationX, locationY } = event.nativeEvent;
    setCurrentPath((prev) => [...prev, { x: locationX, y: locationY }]);
  };

  /**
   * Handle touch end
   */
  const handleTouchEnd = () => {
    if (!isDrawing.current) return;

    isDrawing.current = false;

    if (currentPath.length > 0) {
      const newPath = { points: currentPath };
      setPaths((prev) => [...prev, newPath]);
      setCurrentPath([]);

      if (!hasSignature) {
        setHasSignature(true);
        onSignatureChange?.(true);
      }
    }
  };

  /**
   * Clear signature
   */
  const clearSignature = () => {
    setPaths([]);
    setCurrentPath([]);
    setHasSignature(false);
    onSignatureChange?.(false);
    onSignatureCapture?.('');
  };

  /**
   * Export signature as SVG string
   */
  const exportSignature = useCallback(() => {
    if (paths.length === 0) return '';

    const pathStrings = paths.map((pathData) => getPathData(pathData.points));
    const svgString = pathStrings.join(' ');

    return svgString;
  }, [paths]);

  // Notify parent when signature data changes
  useEffect(() => {
    if (hasSignature) {
      const signatureData = exportSignature();
      if (signatureData) {
        onSignatureCapture?.(signatureData);
      }
    }
  }, [hasSignature, paths, exportSignature, onSignatureCapture]);

  /**
   * Get SVG path data from points
   */
  const getPathData = (points: Point[]): string => {
    if (points.length === 0) return '';

    let path = `M ${points[0].x} ${points[0].y}`;

    for (let i = 1; i < points.length; i++) {
      path += ` L ${points[i].x} ${points[i].y}`;
    }

    return path;
  };

  /**
   * Render signature paths
   */
  const renderPaths = () => {
    return paths.map((pathData, index) => (
      <Path
        key={`path-${index}`}
        d={getPathData(pathData.points)}
        stroke={penColor}
        strokeWidth={penWidth}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ));
  };

  /**
   * Render current path being drawn
   */
  const renderCurrentPath = () => {
    if (currentPath.length === 0) return null;

    return (
      <Path
        d={getPathData(currentPath)}
        stroke={penColor}
        strokeWidth={penWidth}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  };

  /**
   * Render grid lines
   */
  const renderGrid = () => {
    const lines = [];
    const gridSpacing = 40;

    for (let i = 1; i < 4; i++) {
      const y = i * gridSpacing;
      lines.push(
        <Line
          key={`grid-h-${i}`}
          x1="0"
          y1={y}
          x2="100%"
          y2={y}
          stroke="#e2e8f0"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
      );
    }

    return lines;
  };

  return (
    <View style={styles.container}>
      {/* Signature Pad */}
      <View
        style={[styles.signatureContainer, { height }]}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={handleTouchStart}
        onResponderMove={handleTouchMove}
        onResponderRelease={handleTouchEnd}
      >
        <Svg style={styles.svg} width="100%" height={height}>
          <G>{renderGrid()}</G>
          <G>{renderPaths()}</G>
          <G>{renderCurrentPath()}</G>
        </Svg>

        {/* Placeholder when no signature */}
        {!hasSignature && paths.length === 0 && currentPath.length === 0 && (
          <View style={styles.placeholder}>
            <PenTool size={32} color="#cbd5e1" />
          </View>
        )}
      </View>

      {/* Clear Button */}
      {hasSignature && (
        <TouchableOpacity
          style={styles.clearButton}
          onPress={clearSignature}
        >
          <Trash2 size={16} color="#EF4444" />
        </TouchableOpacity>
      )}

      {/* Label */}
      <View style={styles.labelContainer}>
        <Text style={styles.label}>
          {hasSignature ? 'Signature captured' : 'Sign here'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  signatureContainer: {
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#e2e8f0',
    borderRadius: 16,
    overflow: 'hidden',
  },
  svg: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  clearButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 20,
    padding: 8,
  },
  labelContainer: {
    marginTop: 8,
    alignItems: 'center',
  },
  label: {
    fontSize: 12,
    color: '#64748b',
    fontFamily: 'System',
  },
});

// Add Text type support
import { Text } from 'react-native';
