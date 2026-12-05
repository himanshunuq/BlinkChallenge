import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EyeShapeIllustration } from '../components/EyeShapeIllustration';
import { GameButton } from '../components/GameButton';
import { appColors } from '../constants/appColors';
import {
  EYE_SHAPE_CATALOG,
  findEyeShapeInfo,
} from '../features/eyeshape/eyeShapeCatalog';
import {
  deleteEyeShapeImage,
  saveEyeShapeImage,
} from '../services/eyeShapeService';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'EyeShapeResult'>;

export const EyeShapeResultScreen: React.FC<Props> = ({
  navigation,
  route,
}) => {
  const { result, tempImageUri } = route.params;
  const [savedUri, setSavedUri] = useState<string | null>(null);
  const [isImageDeleted, setIsImageDeleted] = useState(false);
  const [storageNote, setStorageNote] = useState<string | null>(null);

  // Auto-delete temporary capture on unmount if user did not explicitly save it
  useEffect(() => {
    return () => {
      if (tempImageUri) {
        deleteEyeShapeImage(tempImageUri).catch(() => {});
      }
    };
  }, [tempImageUri]);

  const handleSavePhoto = async () => {
    try {
      const persisted = await saveEyeShapeImage(tempImageUri);
      setSavedUri(persisted);
      setIsImageDeleted(false);
      setStorageNote('Saved locally on this device.');
    } catch {
      setStorageNote('Could not save image.');
    }
  };

  const handleDeletePhoto = async () => {
    const target = savedUri || tempImageUri;
    await deleteEyeShapeImage(target).catch(() => {});
    setSavedUri(null);
    setIsImageDeleted(true);
    setStorageNote('Captured image deleted from device.');
  };

  const activeUri = savedUri || (!isImageDeleted ? tempImageUri : null);
  const primaryInfo = result.isReliable
    ? findEyeShapeInfo(result.primaryShape)
    : undefined;
  const secondaryInfos = result.isReliable
    ? result.secondaryCharacteristics
        .map((name) => findEyeShapeInfo(name))
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
    : [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.kicker}>ON-DEVICE GEOMETRIC ANALYSIS</Text>
          <Text style={styles.title}>Eye Shape Results</Text>
        </View>

        <View
          style={[
            styles.heroCard,
            !result.isReliable && styles.uncertainHeroCard,
          ]}
        >
          <Text style={styles.heroLabel}>PRIMARY EYE SHAPE</Text>
          <Text style={styles.heroValue}>{result.primaryShape}</Text>
          {result.secondaryCharacteristics.length > 0 ? (
            <Text style={styles.secondaryText}>
              Secondary: {result.secondaryCharacteristics.join(' · ')}
            </Text>
          ) : null}
          <View style={styles.qualityBadge}>
            <Text style={styles.qualityText}>
              Image Quality: {result.imageQuality.toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.sideCard}>
            <Text style={styles.sideLabel}>LEFT EYE</Text>
            <Text style={styles.sideValue}>{result.leftEyeResult}</Text>
            {result.leftMetrics ? (
              <Text style={styles.metricDetail}>
                EAR: {result.leftMetrics.aspectRatio.toFixed(3)} · Tilt:{' '}
                {result.leftMetrics.canthalTiltDegrees.toFixed(1)}°
              </Text>
            ) : null}
          </View>
          <View style={styles.sideCard}>
            <Text style={styles.sideLabel}>RIGHT EYE</Text>
            <Text style={styles.sideValue}>{result.rightEyeResult}</Text>
            {result.rightMetrics ? (
              <Text style={styles.metricDetail}>
                EAR: {result.rightMetrics.aspectRatio.toFixed(3)} · Tilt:{' '}
                {result.rightMetrics.canthalTiltDegrees.toFixed(1)}°
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>What Your Result Indicates</Text>
          {result.isReliable && primaryInfo ? (
            <>
              <Text style={styles.meaningHeading}>{primaryInfo.name}</Text>
              <Text style={styles.bodyText}>{primaryInfo.whatItMeans}</Text>
              <Text style={styles.tipText}>Tip: {primaryInfo.visualTip}</Text>
              {secondaryInfos.map((sec) => (
                <View key={sec.key} style={styles.secondaryMeaningBox}>
                  <Text style={styles.meaningHeading}>
                    Secondary: {sec.name}
                  </Text>
                  <Text style={styles.bodyText}>{sec.whatItMeans}</Text>
                  <Text style={styles.tipText}>Tip: {sec.visualTip}</Text>
                </View>
              ))}
            </>
          ) : (
            <Text style={styles.bodyText}>
              Because this capture did not meet neutral framing, lighting, or eye-openness checks, no shape interpretation is shown. Retake the photo facing straight ahead in even lighting.
            </Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Technical Measurement Details</Text>
          <Text style={styles.bodyText}>{result.explanation}</Text>
          <Text style={styles.limitationText}>{result.limitationNote}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Captured Image Privacy</Text>
          {activeUri ? (
            <Image
              source={{ uri: activeUri }}
              style={styles.thumb}
              resizeMode="cover"
            />
          ) : (
            <Text style={styles.bodyText}>No image stored.</Text>
          )}
          <View style={styles.privacyActions}>
            {!savedUri && !isImageDeleted ? (
              <GameButton
                title="Save Photo Locally"
                variant="secondary"
                onPress={handleSavePhoto}
                style={styles.halfBtn}
              />
            ) : null}
            {!isImageDeleted ? (
              <GameButton
                title="Delete Photo"
                variant="danger"
                onPress={handleDeletePhoto}
                style={styles.halfBtn}
              />
            ) : null}
          </View>
          {storageNote ? (
            <Text style={styles.storageNote}>{storageNote}</Text>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Eight Eye Shape Reference Guide</Text>
          {EYE_SHAPE_CATALOG.map((item) => {
            const isMatch =
              result.primaryShape === item.name ||
              result.secondaryCharacteristics.includes(item.name);
            return (
              <View
                key={item.key}
                style={[styles.refItem, isMatch && styles.refItemHighlighted]}
              >
                <EyeShapeIllustration
                  shapeKey={item.key}
                  highlighted={isMatch}
                />
                <View style={styles.refMeta}>
                  <View style={styles.refTitleRow}>
                    <Text style={styles.refName}>{item.name}</Text>
                    <Text style={styles.refTag}>
                      {item.observableVia2D ? '2D Observable' : 'Model Needed'}
                    </Text>
                  </View>
                  <Text style={styles.refSummary}>{item.summary}</Text>
                  <Text style={styles.refMeaning}>{item.whatItMeans}</Text>
                  <Text style={styles.refTraits}>{item.traits}</Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.actions}>
          <GameButton
            title="Capture Another Photo"
            onPress={() => navigation.replace('EyeShapeCapture')}
          />
          <GameButton
            title="Back to Home"
            variant="outline"
            onPress={() => navigation.popToTop()}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: appColors.background,
  },
  content: {
    padding: 20,
    gap: 16,
    paddingBottom: 32,
  },
  header: {
    alignItems: 'center',
    gap: 4,
  },
  kicker: {
    color: appColors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.6,
  },
  title: {
    color: appColors.textPrimary,
    fontSize: 26,
    fontWeight: '900',
  },
  heroCard: {
    backgroundColor: appColors.surface,
    borderRadius: 22,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: appColors.primary,
    gap: 6,
  },
  uncertainHeroCard: {
    borderColor: appColors.warning,
  },
  heroLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: appColors.textSecondary,
    letterSpacing: 1.5,
  },
  heroValue: {
    fontSize: 26,
    fontWeight: '900',
    color: appColors.textPrimary,
    textAlign: 'center',
  },
  secondaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: appColors.primary,
  },
  qualityBadge: {
    marginTop: 4,
    backgroundColor: appColors.surfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
  },
  qualityText: {
    color: appColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  sideCard: {
    flex: 1,
    backgroundColor: appColors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 4,
  },
  sideLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: appColors.textSecondary,
    letterSpacing: 1,
  },
  sideValue: {
    fontSize: 16,
    fontWeight: '800',
    color: appColors.textPrimary,
  },
  metricDetail: {
    fontSize: 11,
    color: appColors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  card: {
    backgroundColor: appColors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    gap: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: appColors.textPrimary,
  },
  bodyText: {
    fontSize: 13,
    color: appColors.textSecondary,
    lineHeight: 19,
  },
  meaningHeading: {
    fontSize: 14,
    fontWeight: '800',
    color: appColors.primary,
  },
  tipText: {
    fontSize: 12,
    color: appColors.textPrimary,
    lineHeight: 18,
  },
  secondaryMeaningBox: {
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: appColors.surfaceBorder,
    gap: 4,
  },
  limitationText: {
    fontSize: 12,
    color: appColors.textMuted,
    lineHeight: 18,
  },
  thumb: {
    width: '100%',
    height: 160,
    borderRadius: 14,
    backgroundColor: appColors.background,
  },
  privacyActions: {
    flexDirection: 'row',
    gap: 10,
  },
  halfBtn: {
    flex: 1,
  },
  storageNote: {
    fontSize: 12,
    color: appColors.primary,
    fontWeight: '600',
  },
  refItem: {
    flexDirection: 'row',
    gap: 12,
    padding: 10,
    borderRadius: 14,
    backgroundColor: appColors.surfaceElevated,
    borderWidth: 1,
    borderColor: appColors.surfaceBorder,
    alignItems: 'center',
  },
  refItemHighlighted: {
    borderColor: appColors.primary,
  },
  refMeta: {
    flex: 1,
    gap: 2,
  },
  refTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  refName: {
    fontSize: 14,
    fontWeight: '800',
    color: appColors.textPrimary,
  },
  refTag: {
    fontSize: 10,
    fontWeight: '700',
    color: appColors.textMuted,
  },
  refSummary: {
    fontSize: 12,
    color: appColors.textPrimary,
    fontWeight: '600',
  },
  refMeaning: {
    fontSize: 11,
    color: appColors.textSecondary,
    lineHeight: 16,
  },
  refTraits: {
    fontSize: 11,
    color: appColors.textMuted,
  },
  actions: {
    gap: 10,
  },
});
