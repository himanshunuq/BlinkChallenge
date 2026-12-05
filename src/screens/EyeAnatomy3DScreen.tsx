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
  EYE_GLOBAL_SPECS,
  type EyeAnatomyMeshName,
  type EyeAnimationMode,
  findAnatomyPart,
} from '../features/eye3d/eyeAnatomyCatalog';
import type { RootStackParamList } from '../types';
import {
  moderateScale,
  scale,
  verticalScale,
} from '../utils/responsive';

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
  const [showGlobalSpecs, setShowGlobalSpecs] = useState(false);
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
        <View style={styles.titleWrap}>
          <Text style={styles.title}>3D Eye Anatomy</Text>
          <Text style={styles.hintText}>
            Drag to rotate · Pinch to zoom · Tap any structure
          </Text>
        </View>
        <View style={styles.topActions}>
          <GameButton
            title="Eye Specs"
            variant="secondary"
            onPress={() => setShowGlobalSpecs((v) => !v)}
            style={styles.smallBtn}
          />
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

      {showGlobalSpecs ? (
        <View style={styles.globalSpecsRow}>
          {EYE_GLOBAL_SPECS.map((spec) => (
            <View key={spec.label} style={styles.globalSpecChip}>
              <Text style={styles.globalSpecValue}>{spec.value}</Text>
              <Text style={styles.globalSpecLabel}>{spec.label}</Text>
            </View>
          ))}
        </View>
      ) : null}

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

        {selectedPart && isLoaded ? (
          <View style={styles.floatingSelectedBadge}>
            <View
              style={[
                styles.swatchDot,
                { backgroundColor: selectedPart.colorHex },
              ]}
            />
            <Text style={styles.floatingSelectedText}>
              {selectedPart.name} ({selectedPart.latinName})
            </Text>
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
              <View
                style={[styles.chipDot, { backgroundColor: part.colorHex }]}
              />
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
            <View style={styles.infoTitleBlock}>
              <Text style={styles.infoTitle}>{selectedPart.name}</Text>
              <Text style={styles.latinSub}>{selectedPart.latinName}</Text>
            </View>
            <Text style={styles.layerBadge}>
              {selectedPart.layer.toUpperCase()} LAYER
            </Text>
          </View>

          <Text style={styles.infoSummary}>
            {selectedPart.shortDescription}
          </Text>

          <View style={styles.specsGrid}>
            <View style={styles.specBox}>
              <Text style={styles.specLabel}>DIMENSIONS</Text>
              <Text style={styles.specText}>{selectedPart.dimensions}</Text>
            </View>
            <View style={styles.specBox}>
              <Text style={styles.specLabel}>OPTICAL ROLE</Text>
              <Text style={styles.specText}>{selectedPart.opticalRole}</Text>
            </View>
          </View>

          <Text style={styles.infoLine}>
            <Text style={styles.infoKey}>Function: </Text>
            {selectedPart.functionDesc}
          </Text>
          <Text style={styles.infoLine}>
            <Text style={styles.infoKey}>Location: </Text>
            {selectedPart.location}
          </Text>
          <Text style={styles.infoLine}>
            <Text style={styles.infoKey}>Blood & Nerve Supply: </Text>
            {selectedPart.bloodAndNerveSupply}
          </Text>
          <Text style={styles.infoLine}>
            <Text style={styles.infoKey}>Related Topics: </Text>
            {selectedPart.relatedTopics}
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
    paddingHorizontal: scale(10),
    paddingTop: verticalScale(6),
    gap: verticalScale(6),
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: scale(6),
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    fontSize: moderateScale(17, 0.4),
    fontWeight: '900',
    color: appColors.textPrimary,
  },
  hintText: {
    fontSize: moderateScale(10, 0.35),
    color: appColors.textSecondary,
  },
  topActions: {
    flexDirection: 'row',
    gap: scale(4),
  },
  smallBtn: {
    minHeight: verticalScale(30),
    paddingVertical: verticalScale(4),
    paddingHorizontal: scale(9),
  },
  globalSpecsRow: {
    flexDirection: 'row',
    gap: scale(6),
  },
  globalSpecChip: {
    flex: 1,
    backgroundColor: appColors.surface,
    borderRadius: scale(10),
    paddingVertical: verticalScale(6),
    paddingHorizontal: scale(6),
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    alignItems: 'center',
  },
  globalSpecValue: {
    fontSize: moderateScale(11, 0.35),
    fontWeight: '800',
    color: appColors.primary,
  },
  globalSpecLabel: {
    fontSize: moderateScale(9, 0.35),
    color: appColors.textMuted,
    fontWeight: '600',
  },
  viewerWrapper: {
    flex: 1.15,
    minHeight: verticalScale(210),
    borderRadius: scale(18),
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
    gap: verticalScale(8),
  },
  loadingText: {
    color: appColors.textPrimary,
    fontSize: moderateScale(12, 0.35),
    fontWeight: '700',
  },
  errorText: {
    color: appColors.danger,
    fontSize: moderateScale(12, 0.35),
    fontWeight: '700',
    padding: scale(14),
    textAlign: 'center',
  },
  floatingSelectedBadge: {
    position: 'absolute',
    top: verticalScale(8),
    left: scale(8),
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(6),
    backgroundColor: appColors.overlayGlass,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    borderRadius: 999,
    paddingHorizontal: scale(10),
    paddingVertical: verticalScale(4),
  },
  swatchDot: {
    width: scale(8),
    height: scale(8),
    borderRadius: scale(4),
  },
  floatingSelectedText: {
    fontSize: moderateScale(11, 0.35),
    fontWeight: '700',
    color: appColors.textPrimary,
  },
  viewPresetBar: {
    position: 'absolute',
    bottom: verticalScale(8),
    left: scale(8),
    right: scale(8),
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: scale(5),
  },
  presetChip: {
    flex: 1,
    backgroundColor: appColors.overlayGlass,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    borderRadius: scale(9),
    paddingVertical: verticalScale(6),
    alignItems: 'center',
  },
  presetChipActive: {
    borderColor: appColors.primary,
    backgroundColor: appColors.primaryMuted,
  },
  presetText: {
    fontSize: moderateScale(10, 0.35),
    fontWeight: '700',
    color: appColors.textPrimary,
  },
  presetTextActive: {
    color: appColors.primary,
  },
  layersPopup: {
    position: 'absolute',
    top: verticalScale(8),
    right: scale(8),
    backgroundColor: appColors.overlayGlass,
    borderRadius: scale(10),
    padding: scale(6),
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: verticalScale(4),
  },
  layerRow: {
    paddingHorizontal: scale(8),
    paddingVertical: verticalScale(5),
    borderRadius: scale(7),
    backgroundColor: appColors.surface,
  },
  layerRowActive: {
    borderWidth: 1,
    borderColor: appColors.primary,
  },
  layerLabel: {
    color: appColors.textPrimary,
    fontSize: moderateScale(10, 0.35),
    fontWeight: '700',
  },
  animSection: {
    gap: verticalScale(3),
  },
  horizontalList: {
    gap: scale(6),
    paddingRight: scale(6),
  },
  pillChip: {
    backgroundColor: appColors.surface,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    borderRadius: 999,
    paddingHorizontal: scale(11),
    paddingVertical: verticalScale(5),
  },
  pillChipActive: {
    backgroundColor: appColors.secondaryMuted,
    borderColor: appColors.secondary,
  },
  pillText: {
    fontSize: moderateScale(11, 0.35),
    fontWeight: '700',
    color: appColors.textSecondary,
  },
  pillTextActive: {
    color: appColors.secondary,
  },
  animDescription: {
    fontSize: moderateScale(10, 0.35),
    color: appColors.textSecondary,
    paddingHorizontal: scale(2),
  },
  partsStrip: {
    maxHeight: verticalScale(34),
  },
  partChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(5),
    backgroundColor: appColors.surfaceElevated,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    borderRadius: scale(9),
    paddingHorizontal: scale(10),
    paddingVertical: verticalScale(5),
  },
  chipDot: {
    width: scale(7),
    height: scale(7),
    borderRadius: scale(4),
  },
  partChipActive: {
    borderColor: appColors.primary,
    backgroundColor: appColors.primaryMuted,
  },
  partChipText: {
    fontSize: moderateScale(11, 0.35),
    fontWeight: '700',
    color: appColors.textSecondary,
  },
  partChipTextActive: {
    color: appColors.primary,
  },
  infoPanel: {
    flex: 0.9,
    backgroundColor: appColors.surface,
    borderRadius: scale(14),
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    marginBottom: verticalScale(4),
  },
  infoPanelContent: {
    padding: scale(11),
    gap: verticalScale(5),
  },
  infoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoTitleBlock: {
    flex: 1,
  },
  infoTitle: {
    fontSize: moderateScale(15, 0.4),
    fontWeight: '900',
    color: appColors.textPrimary,
  },
  latinSub: {
    fontSize: moderateScale(11, 0.35),
    color: appColors.textMuted,
    fontStyle: 'italic',
  },
  layerBadge: {
    fontSize: moderateScale(9, 0.35),
    fontWeight: '800',
    color: appColors.primary,
    backgroundColor: appColors.primaryMuted,
    paddingHorizontal: scale(7),
    paddingVertical: verticalScale(3),
    borderRadius: scale(6),
    overflow: 'hidden',
  },
  infoSummary: {
    fontSize: moderateScale(12, 0.35),
    fontWeight: '600',
    color: appColors.textPrimary,
    lineHeight: verticalScale(17),
  },
  specsGrid: {
    flexDirection: 'row',
    gap: scale(8),
    marginVertical: verticalScale(2),
  },
  specBox: {
    flex: 1,
    backgroundColor: appColors.surfaceElevated,
    borderRadius: scale(10),
    padding: scale(8),
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: verticalScale(2),
  },
  specLabel: {
    fontSize: moderateScale(9, 0.35),
    fontWeight: '800',
    color: appColors.primary,
    letterSpacing: 0.8,
  },
  specText: {
    fontSize: moderateScale(10, 0.35),
    color: appColors.textPrimary,
    lineHeight: verticalScale(14),
  },
  infoLine: {
    fontSize: moderateScale(11, 0.35),
    color: appColors.textSecondary,
    lineHeight: verticalScale(16),
  },
  infoFact: {
    fontSize: moderateScale(11, 0.35),
    color: appColors.accentWarm,
    lineHeight: verticalScale(16),
  },
  infoKey: {
    fontWeight: '800',
    color: appColors.textPrimary,
  },
  disclaimer: {
    fontSize: moderateScale(9.5, 0.35),
    color: appColors.textMuted,
    marginTop: verticalScale(2),
  },
});
