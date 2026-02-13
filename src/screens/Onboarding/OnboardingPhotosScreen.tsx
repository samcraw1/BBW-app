import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Button, ProgressBar } from '../../components';
import { useThemeStore } from '../../store';
import { Spacing, Typography, BorderRadius, MIN_PHOTOS, MAX_PHOTOS } from '../../constants';

export function OnboardingPhotosScreen({ navigation, route }: any) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  const [photos, setPhotos] = useState<string[]>([]);

  const pickPhoto = async (index: number) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const newPhotos = [...photos];
      if (index < photos.length) {
        newPhotos[index] = result.assets[0].uri;
      } else {
        newPhotos.push(result.assets[0].uri);
      }
      setPhotos(newPhotos);
    }
  };

  const removePhoto = (index: number) => {
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const slots = Array.from({ length: MAX_PHOTOS });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ProgressBar progress={4 / 10} style={styles.progress} />
      <View style={styles.header}>
        <Button title="" onPress={() => navigation.goBack()} variant="ghost" icon={<Ionicons name="arrow-back" size={24} color={colors.text} />} />
      </View>
      <View style={styles.content}>
        <Text style={[Typography.displayMedium, { color: colors.text }]}>Add your photos</Text>
        <Text style={[Typography.bodyLarge, { color: colors.textSecondary, marginTop: Spacing.sm }]}>
          At least {MIN_PHOTOS} photos required. Show off your best self!
        </Text>
        <View style={styles.grid}>
          {slots.map((_, index) => (
            <TouchableOpacity
              key={index}
              style={[styles.photoSlot, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              onPress={() => pickPhoto(index)}
            >
              {photos[index] ? (
                <>
                  <Image source={{ uri: photos[index] }} style={styles.photo} />
                  <TouchableOpacity style={[styles.removeBtn, { backgroundColor: colors.error }]} onPress={() => removePhoto(index)}>
                    <Ionicons name="close" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                </>
              ) : (
                <View style={styles.addIcon}>
                  <Ionicons name="add" size={32} color={colors.textTertiary} />
                  {index === 0 && <Text style={[Typography.caption, { color: colors.textTertiary, marginTop: 2 }]}>Main</Text>}
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>
      <View style={styles.footer}>
        <Button title="Continue" onPress={() => navigation.navigate('OnboardingBodyType', { ...route.params, photos })} disabled={photos.length < MIN_PHOTOS} size="lg" style={{ width: '100%' }} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  progress: { marginHorizontal: Spacing.lg, marginTop: Spacing.sm },
  header: { paddingHorizontal: Spacing.sm, alignItems: 'flex-start' },
  content: { flex: 1, paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: Spacing.xl },
  photoSlot: { width: '30%', aspectRatio: 3 / 4, borderRadius: BorderRadius.md, borderWidth: 1.5, borderStyle: 'dashed', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  photo: { width: '100%', height: '100%', resizeMode: 'cover' },
  removeBtn: { position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  addIcon: { alignItems: 'center' },
  footer: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
});
