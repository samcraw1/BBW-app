import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, ProgressBar, Card } from '../../components';
import { useThemeStore } from '../../store';
import { Spacing, Typography, BorderRadius, PROMPT_QUESTIONS, MIN_PROMPTS } from '../../constants';

export function OnboardingPromptsScreen({ navigation, route }: any) {
  const { theme } = useThemeStore();
  const { colors } = theme;
  const [prompts, setPrompts] = useState<{ question: string; answer: string }[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editAnswer, setEditAnswer] = useState('');
  const [selectedQuestion, setSelectedQuestion] = useState('');

  const usedQuestions = prompts.map((p) => p.question);

  const handleSelectQuestion = (q: string) => {
    setSelectedQuestion(q);
    setEditAnswer('');
    setShowPicker(false);
    setEditingIndex(prompts.length);
  };

  const handleSaveAnswer = () => {
    if (!editAnswer.trim()) return;
    const newPrompt = { question: selectedQuestion, answer: editAnswer.trim() };
    if (editingIndex !== null && editingIndex < prompts.length) {
      const updated = [...prompts];
      updated[editingIndex] = newPrompt;
      setPrompts(updated);
    } else {
      setPrompts([...prompts, newPrompt]);
    }
    setEditingIndex(null);
    setSelectedQuestion('');
    setEditAnswer('');
  };

  const handleRemove = (index: number) => {
    setPrompts(prompts.filter((_, i) => i !== index));
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ProgressBar progress={7 / 10} style={styles.progress} />
      <View style={styles.header}>
        <Button title="" onPress={() => navigation.goBack()} variant="ghost" icon={<Ionicons name="arrow-back" size={24} color={colors.text} />} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[Typography.displayMedium, { color: colors.text }]}>Vibe Check</Text>
        <Text style={[Typography.bodyLarge, { color: colors.textSecondary, marginTop: Spacing.sm }]}>
          Answer {MIN_PROMPTS} prompts to show off your personality
        </Text>

        {prompts.map((p, index) => (
          <Card key={index} style={{ marginTop: Spacing.md }}>
            <Text style={[Typography.labelMedium, { color: colors.primary }]}>{p.question}</Text>
            <Text style={[Typography.bodyLarge, { color: colors.text, marginTop: Spacing.xs }]}>{p.answer}</Text>
            <TouchableOpacity onPress={() => handleRemove(index)} style={styles.removeBtn}>
              <Ionicons name="close-circle" size={20} color={colors.textTertiary} />
            </TouchableOpacity>
          </Card>
        ))}

        {selectedQuestion ? (
          <Card style={{ marginTop: Spacing.md }}>
            <Text style={[Typography.labelMedium, { color: colors.primary }]}>{selectedQuestion}</Text>
            <TextInput
              style={[styles.answerInput, { color: colors.text, borderColor: colors.border }]}
              placeholder="Your answer..."
              placeholderTextColor={colors.textTertiary}
              value={editAnswer}
              onChangeText={setEditAnswer}
              multiline
              autoFocus
              maxLength={200}
            />
            <View style={styles.answerActions}>
              <Button title="Cancel" onPress={() => { setSelectedQuestion(''); setEditAnswer(''); }} variant="ghost" size="sm" />
              <Button title="Save" onPress={handleSaveAnswer} disabled={!editAnswer.trim()} size="sm" />
            </View>
          </Card>
        ) : prompts.length < MIN_PROMPTS ? (
          <TouchableOpacity
            style={[styles.addPrompt, { borderColor: colors.primary }]}
            onPress={() => setShowPicker(true)}
          >
            <Ionicons name="add" size={24} color={colors.primary} />
            <Text style={[Typography.labelMedium, { color: colors.primary, marginLeft: Spacing.sm }]}>
              Add a prompt ({prompts.length}/{MIN_PROMPTS})
            </Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <Button title="Continue" onPress={() => navigation.navigate('OnboardingLookingFor', { ...route.params, prompts })} disabled={prompts.length < MIN_PROMPTS} size="lg" style={{ width: '100%' }} />
      </View>

      <Modal visible={showPicker} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
          <View style={styles.modalHeader}>
            <Text style={[Typography.headlineMedium, { color: colors.text }]}>Choose a prompt</Text>
            <TouchableOpacity onPress={() => setShowPicker(false)}>
              <Ionicons name="close" size={28} color={colors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: Spacing.lg }}>
            {PROMPT_QUESTIONS.filter((q) => !usedQuestions.includes(q)).map((q) => (
              <TouchableOpacity key={q} style={[styles.promptOption, { borderColor: colors.border }]} onPress={() => handleSelectQuestion(q)}>
                <Text style={[Typography.bodyLarge, { color: colors.text }]}>{q}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  progress: { marginHorizontal: Spacing.lg, marginTop: Spacing.sm },
  header: { paddingHorizontal: Spacing.sm, alignItems: 'flex-start' },
  content: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: 100 },
  removeBtn: { position: 'absolute', top: Spacing.sm, right: Spacing.sm },
  answerInput: { marginTop: Spacing.sm, borderBottomWidth: 1, paddingVertical: Spacing.sm, fontSize: 16 },
  answerActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: Spacing.sm },
  addPrompt: { marginTop: Spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: Spacing.md, borderRadius: BorderRadius.md, borderWidth: 1.5, borderStyle: 'dashed' },
  footer: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.lg, borderBottomWidth: 0.5, borderBottomColor: '#E7E5E4' },
  promptOption: { paddingVertical: Spacing.md, borderBottomWidth: 0.5 },
});
