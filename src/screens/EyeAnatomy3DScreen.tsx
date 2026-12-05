import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WebView, {
  type WebViewMessageEvent,
  type WebViewProps,
} from 'react-native-webview';
import { GameButton } from '../components/GameButton';
import { appColors } from '../constants/appColors';
import {
  EYE_ANATOMY_CATALOG,
  EYE_ANIMATION_MODES,
  type EyeAnatomyMeshName,
  type EyeAnimationMode,
  findAnatomyPart,
} from '../features/eye3d/eyeAnatomyCatalog';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'EyeAnatomy3D'>;

export const EyeAnatomy3DScreen: React.FC<Props> = ({ navigation }) => {
  const webViewRef = useRef<WebView<WebViewProps>>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isCrossSection, setIsCrossSection] = useState(false);
  const [selectedMesh, setSelectedMesh] =
    useState<EyeAnatomyMeshName>('Cornea');
  const [animationMode, setAnimationMode] = useState<EyeAnimationMode>('none');
  const [showLayersPanel, setShowLayersPanel] = useState(false);
  const [layers, setLayers] = useState({
    outer: true,
    middle: true,
    inner: true,
  });

  const sendCommand = useCallback((cmd: Record<string, unknown>) => {
    const js = `window.handleEye3DCommand && window.handleEye3DCommand(${JSON.stringify(cmd)}); true;`;
    webViewRef.current?.injectJavaScript(js);
  }, []);

  const handleMessage = useCallback((event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'modelLoaded') {
        setIsLoaded(true);
        setLoadError(null);
      } else if (data.type === 'modelError') {
        setLoadError(data.message || 'Unable to load 3D model.');
      } else if (data.type === 'partSelected' && data.name) {
        setSelectedMesh(data.name as EyeAnatomyMeshName);
      }
    } catch {
      // Ignore malformed messages
    }
  }, []);

  const handleSelectPart = (meshName: EyeAnatomyMeshName) => {
    setSelectedMesh(meshName);
    sendCommand({ action: 'selectPart', name: meshName });
  };

  const handleSetView = (view: 'front' | 'side' | 'crossSection' | 'reset') => {
    if (view === 'crossSection') {
      setIsCrossSection(true);
    } else if (view === 'reset') {
      setIsCrossSection(false);
      setAnimationMode('none');
      setLayers({ outer: true, middle: true, inner: true });
      sendCommand({ action: 'setAnimation', mode: 'none' });
      sendCommand({
        action: 'setLayers',
        layers: { outer: true, middle: true, inner: true },
      });
    }
    sendCommand({ action: 'setView', view });
  };

  const handleToggleCrossSection = () => {
    const next = !isCrossSection;
    setIsCrossSection(next);
    sendCommand({ action: 'setCrossSection', enabled: next });
  };

  const handleSelectAnimation = (mode: EyeAnimationMode) => {
    setAnimationMode(mode);
    if (mode === 'visionPath' || mode === 'lensAccommodation') {
      setIsCrossSection(true);
    } else if (mode === 'pupilDilation') {
      setIsCrossSection(false);
    }
    sendCommand({ action: 'setAnimation', mode });
  };

  const handleToggleLayer = (key: 'outer' | 'middle' | 'inner') => {
    const next = { ...layers, [key]: !layers[key] };
    setLayers(next);
    sendCommand({ action: 'setLayers', layers: next });
  };

  const selectedPart = findAnatomyPart(selectedMesh);
  const activeAnimInfo = EYE_ANIMATION_MODES.find(
    (m) => m.mode === animationMode,
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.title}>3D Eye Anatomy</Text>
          <Text style={styles.hintText}>
            Drag to rotate · Pinch to zoom · Tap any structure
          </Text>
        </View>
        <View style={styles.topActions}>
          <GameButton
            title="Reset"
            variant="secondary"
            onPress={() => handleSetView('reset')}
            style={styles.smallBtn}
          />
          <GameButton
            title="Back"
            variant="outline"
            onPress={() => navigation.goBack()}
            style={styles.smallBtn}
          />
        </View>
      </View>

      {/* 3D WebView Viewport */}
      <View style={styles.viewerWrapper}>
        <WebView<WebViewProps>
          ref={webViewRef}
          source={{ uri: 'file:///android_asset/eye3d/index.html' }}
          style={styles.webview}
          originWhitelist={['*']}
          allowFileAccess
          allowFileAccessFromFileURLs
          allowUniversalAccessFromFileURLs
          javaScriptEnabled
          domStorageEnabled
          onMessage={handleMessage}
          scrollEnabled={false}
          overScrollMode="never"
        />

        {!isLoaded && !loadError ? (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={appColors.primary} />
            <Text style={styles.loadingText}>Loading 3D eye anatomy...</Text>
          </View>
        ) : null}

        {loadError ? (
          <View style={styles.loadingOverlay}>
            <Text style={styles.errorText}>{loadError}</Text>
          </View>
        ) : null}

        {/* Floating Camera View Controls */}
        <View style={styles.viewPresetBar}>
          <Pressable
            onPress={() => handleSetView('front')}
            style={styles.presetChip}
          >
            <Text style={styles.presetText}>Front</Text>
          </Pressable>
          <Pressable
            onPress={() => handleSetView('side')}
            style={styles.presetChip}
          >
            <Text style={styles.presetText}>Side</Text>
          </Pressable>
          <Pressable
            onPress={handleToggleCrossSection}
            style={[
              styles.presetChip,
              isCrossSection && styles.presetChipActive,
            ]}
          >
            <Text
              style={[
                styles.presetText,
                isCrossSection && styles.presetTextActive,
              ]}
            >
              {isCrossSection ? 'Inside: ON' : 'Explore Inside'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setShowLayersPanel((v) => !v)}
            style={[
              styles.presetChip,
              showLayersPanel && styles.presetChipActive,
            ]}
          >
            <Text
              style={[
                styles.presetText,
                showLayersPanel && styles.presetTextActive,
              ]}
            >
              Layers
            </Text>
          </Pressable>
        </View>

        {showLayersPanel ? (
          <View style={styles.layersPopup}>
            {(
              [
                ['outer', 'Outer (Sclera / Cornea)'],
                ['middle', 'Middle (Choroid / Iris / Ciliary)'],
                ['inner', 'Inner (Retina / Lens / Nerve)'],
              ] as const
            ).map(([key, label]) => (
              <Pressable
                key={key}
                onPress={() => handleToggleLayer(key)}
                style={[
                  styles.layerRow,
                  layers[key] && styles.layerRowActive,
                ]}
              >
                <Text style={styles.layerLabel}>
                  {layers[key] ? '✓ ' : '○ '}
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      {/* Animation Modes */}
      <View style={styles.animSection}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalList}
        >
          {EYE_ANIMATION_MODES.map((item) => {
            const active = animationMode === item.mode;
            return (
              <Pressable
                key={item.mode}
                onPress={() => handleSelectAnimation(item.mode)}
                style={[styles.pillChip, active && styles.pillChipActive]}
              >
                <Text
                  style={[styles.pillText, active && styles.pillTextActive]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        {activeAnimInfo && activeAnimInfo.mode !== 'none' ? (
          <Text style={styles.animDescription}>
            {activeAnimInfo.description}
          </Text>
        ) : null}
      </View>

      {/* Anatomical Structure Selector */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.partsStrip}
        contentContainerStyle={styles.horizontalList}
      >
        {EYE_ANATOMY_CATALOG.map((part) => {
          const active = selectedMesh === part.meshName;
          return (
            <Pressable
              key={part.meshName}
              onPress={() => handleSelectPart(part.meshName)}
              style={[styles.partChip, active && styles.partChipActive]}
            >
              <Text
                style={[styles.partChipText, active && styles.partChipTextActive]}
              >
                {part.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Component Educational Information Panel */}
      {selectedPart ? (
        <ScrollView
          style={styles.infoPanel}
          contentContainerStyle={styles.infoPanelContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.infoHeader}>
            <Text style={styles.infoTitle}>{selectedPart.name}</Text>
            <Text style={styles.layerBadge}>
              {selectedPart.layer.toUpperCase()} LAYER
            </Text>
          </View>
          <Text style={styles.infoSummary}>
            {selectedPart.shortDescription}
          </Text>
          <Text style={styles.infoLine}>
            <Text style={styles.infoKey}>Function: </Text>
            {selectedPart.functionDesc}
          </Text>
          <Text style={styles.infoLine}>
            <Text style={styles.infoKey}>Location: </Text>
            {selectedPart.location}
          </Text>
          <Text style={styles.infoFact}>
            <Text style={styles.infoKey}>Did you know? </Text>
            {selectedPart.funFact}
          </Text>
          <Text style={styles.disclaimer}>
            Educational 3D anatomy reference only — not a scan of your eye or a medical diagnostic tool.
          </Text>
        </ScrollView>
      ) : null}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appColors.background,
    paddingHorizontal: 12,
    paddingTop: 8,
    gap: 8,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 19,
    fontWeight: '900',
    color: appColors.textPrimary,
  },
  hintText: {
    fontSize: 11,
    color: appColors.textSecondary,
  },
  topActions: {
    flexDirection: 'row',
    gap: 6,
  },
  smallBtn: {
    minHeight: 34,
    paddingVertical: 5,
    paddingHorizontal: 11,
  },
  viewerWrapper: {
    flex: 1.25,
    minHeight: 230,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: appColors.background,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    position: 'relative',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: appColors.overlayDark,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    color: appColors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  errorText: {
    color: appColors.danger,
    fontSize: 13,
    fontWeight: '700',
    padding: 16,
    textAlign: 'center',
  },
  viewPresetBar: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  presetChip: {
    flex: 1,
    backgroundColor: appColors.overlayGlass,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    borderRadius: 10,
    paddingVertical: 7,
    alignItems: 'center',
  },
  presetChipActive: {
    borderColor: appColors.primary,
    backgroundColor: appColors.primaryMuted,
  },
  presetText: {
    fontSize: 11,
    fontWeight: '700',
    color: appColors.textPrimary,
  },
  presetTextActive: {
    color: appColors.primary,
  },
  layersPopup: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: appColors.overlayGlass,
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 6,
  },
  layerRow: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: appColors.surface,
  },
  layerRowActive: {
    borderWidth: 1,
    borderColor: appColors.primary,
  },
  layerLabel: {
    color: appColors.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  animSection: {
    gap: 4,
  },
  horizontalList: {
    gap: 8,
    paddingRight: 8,
  },
  pillChip: {
    backgroundColor: appColors.surface,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  pillChipActive: {
    backgroundColor: appColors.secondaryMuted,
    borderColor: appColors.secondary,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
    color: appColors.textSecondary,
  },
  pillTextActive: {
    color: appColors.secondary,
  },
  animDescription: {
    fontSize: 11,
    color: appColors.textSecondary,
    paddingHorizontal: 2,
  },
  partsStrip: {
    maxHeight: 38,
  },
  partChip: {
    backgroundColor: appColors.surfaceElevated,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    justifyContent: 'center',
  },
  partChipActive: {
    borderColor: appColors.primary,
    backgroundColor: appColors.primaryMuted,
  },
  partChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: appColors.textSecondary,
  },
  partChipTextActive: {
    color: appColors.primary,
  },
  infoPanel: {
    flex: 0.78,
    backgroundColor: appColors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    marginBottom: 6,
  },
  infoPanelContent: {
    padding: 12,
    gap: 6,
  },
  infoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: appColors.textPrimary,
  },
  layerBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: appColors.primary,
    backgroundColor: appColors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  infoSummary: {
    fontSize: 13,
    fontWeight: '600',
    color: appColors.textPrimary,
    lineHeight: 18,
  },
  infoLine: {
    fontSize: 12,
    color: appColors.textSecondary,
    lineHeight: 17,
  },
  infoFact: {
    fontSize: 12,
    color: appColors.accentWarm,
    lineHeight: 17,
  },
  infoKey: {
    fontWeight: '800',
    color: appColors.textPrimary,
  },
  disclaimer: {
    fontSize: 10,
    color: appColors.textMuted,
    marginTop: 2,
  },
});
