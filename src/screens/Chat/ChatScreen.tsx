import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore, useChatStore, useMatchStore } from '../../store';
import { Spacing, Typography, BorderRadius } from '../../constants';
import { Avatar } from '../../components';
import { formatMessageTime } from '../../utils/helpers';
import { ChatMessage } from '../../types';

export function ChatScreen({ navigation, route }: any) {
  const { matchId, profileName, profilePhoto } = route.params;
  const { theme } = useThemeStore();
  const { colors } = theme;
  const {
    messages, isLoading, fetchMessages, sendMessage, markAsRead,
    subscribeToMessages, unsubscribe, generateIcebreaker, clearMessages,
  } = useChatStore();
  const { unmatch } = useMatchStore();
  const [inputText, setInputText] = useState('');
  const [icebreakerLoading, setIcebreakerLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    fetchMessages(matchId);
    markAsRead(matchId);
    subscribeToMessages(matchId);
    return () => { unsubscribe(); clearMessages(); };
  }, [matchId]);

  const handleSend = () => {
    if (!inputText.trim()) return;
    sendMessage(matchId, inputText.trim());
    setInputText('');
  };

  const handleIcebreaker = async () => {
    setIcebreakerLoading(true);
    const message = await generateIcebreaker(matchId, '');
    setIcebreakerLoading(false);
    if (message) {
      sendMessage(matchId, message, 'ai_icebreaker');
    }
  };

  const handleUnmatch = () => {
    Alert.alert('Unmatch', `Are you sure you want to unmatch with ${profileName}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Unmatch', style: 'destructive', onPress: () => { unmatch(matchId); navigation.goBack(); } },
    ]);
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => (
    <View style={[styles.messageBubble, item.isOwn ? styles.ownMessage : styles.otherMessage]}>
      <View style={[
        styles.bubble,
        { backgroundColor: item.isOwn ? colors.primary : colors.surfaceSecondary },
        item.message_type === 'ai_icebreaker' && { borderWidth: 1, borderColor: colors.premium },
      ]}>
        {item.message_type === 'ai_icebreaker' && (
          <View style={styles.icebreakerLabel}>
            <Ionicons name="sparkles" size={12} color={colors.premium} />
            <Text style={[Typography.caption, { color: colors.premium, marginLeft: 2 }]}>AI Icebreaker</Text>
          </View>
        )}
        <Text style={[Typography.bodyMedium, { color: item.isOwn ? '#FFFFFF' : colors.text }]}>
          {item.content}
        </Text>
        <Text style={[Typography.caption, { color: item.isOwn ? 'rgba(255,255,255,0.6)' : colors.textTertiary, marginTop: 2, textAlign: 'right' }]}>
          {formatMessageTime(item.created_at)}
          {item.isOwn && item.is_read && ' ✓✓'}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Avatar uri={profilePhoto} name={profileName} size={36} />
        <Text style={[Typography.labelLarge, { color: colors.text, flex: 1, marginLeft: Spacing.sm }]}>
          {profileName}
        </Text>
        <TouchableOpacity onPress={handleUnmatch}>
          <Ionicons name="ellipsis-vertical" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        inverted
        contentContainerStyle={{ padding: Spacing.md }}
        ListEmptyComponent={
          <View style={styles.emptyChat}>
            <Text style={[Typography.bodyLarge, { color: colors.textSecondary, textAlign: 'center' }]}>
              Say hello! Break the ice with a message.
            </Text>
          </View>
        }
      />

      {/* Input */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={[styles.inputRow, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <TouchableOpacity onPress={handleIcebreaker} disabled={icebreakerLoading}>
            <Ionicons name="sparkles" size={24} color={icebreakerLoading ? colors.textTertiary : colors.premium} />
          </TouchableOpacity>
          <TextInput
            style={[styles.input, { backgroundColor: colors.surfaceSecondary, color: colors.text }]}
            placeholder="Type a message..."
            placeholderTextColor={colors.textTertiary}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={1000}
          />
          <TouchableOpacity onPress={handleSend} disabled={!inputText.trim()}>
            <Ionicons name="send" size={24} color={inputText.trim() ? colors.primary : colors.textTertiary} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderBottomWidth: 0.5, gap: 8 },
  messageBubble: { marginBottom: Spacing.sm },
  ownMessage: { alignItems: 'flex-end' },
  otherMessage: { alignItems: 'flex-start' },
  bubble: { maxWidth: '78%', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: BorderRadius.lg },
  icebreakerLabel: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 100 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderTopWidth: 0.5, gap: 8 },
  input: { flex: 1, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, fontSize: 16, maxHeight: 100 },
});
