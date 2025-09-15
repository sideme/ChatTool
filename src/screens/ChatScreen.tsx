import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { TextInput, Button, Card, Text, FAB, Menu, Divider } from 'react-native-paper';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Message, AIProvider } from '../types';
import { ChatService } from '../services/ChatService';
import { MessageBubble } from '../components/MessageBubble';
import { ProviderSelector } from '../components/ProviderSelector';

const ChatScreen = ({ navigation }: any) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [currentProvider, setCurrentProvider] = useState<string>('');
  const [showProviderMenu, setShowProviderMenu] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    loadProviders();
    loadMessages();
  }, []);

  const loadProviders = async () => {
    try {
      const storedProviders = await AsyncStorage.getItem('ai_providers');
      if (storedProviders) {
        const parsedProviders = JSON.parse(storedProviders);
        setProviders(parsedProviders);
        if (parsedProviders.length > 0) {
          const enabledProvider = parsedProviders.find((p: AIProvider) => p.enabled);
          setCurrentProvider(enabledProvider?.id || parsedProviders[0].id);
        }
      } else {
        // Initialize with default providers
        const defaultProviders: AIProvider[] = [
          {
            id: 'openai',
            name: 'OpenAI GPT-4',
            apiKey: '',
            baseUrl: 'https://api.openai.com/v1',
            enabled: true,
            model: 'gpt-4',
          },
          {
            id: 'anthropic',
            name: 'Anthropic Claude',
            apiKey: '',
            baseUrl: 'https://api.anthropic.com/v1',
            enabled: false,
            model: 'claude-3-sonnet-20240229',
          },
          {
            id: 'google',
            name: 'Google Gemini',
            apiKey: '',
            baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
            enabled: false,
            model: 'gemini-pro',
          },
        ];
        setProviders(defaultProviders);
        setCurrentProvider('openai');
        await AsyncStorage.setItem('ai_providers', JSON.stringify(defaultProviders));
      }
    } catch (error) {
      console.error('Error loading providers:', error);
    }
  };

  const loadMessages = async () => {
    try {
      const storedMessages = await AsyncStorage.getItem('chat_messages');
      if (storedMessages) {
        setMessages(JSON.parse(storedMessages));
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const saveMessages = async (newMessages: Message[]) => {
    try {
      await AsyncStorage.setItem('chat_messages', JSON.stringify(newMessages));
    } catch (error) {
      console.error('Error saving messages:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!inputText.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      content: inputText.trim(),
      role: 'user',
      timestamp: new Date(),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputText('');
    setIsLoading(true);

    try {
      const provider = providers.find(p => p.id === currentProvider);
      if (!provider || !provider.apiKey) {
        Alert.alert('Error', 'Please configure API key for the selected provider in Settings');
        setIsLoading(false);
        return;
      }

      const response = await ChatService.sendMessage(
        newMessages,
        provider
      );

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: response,
        role: 'assistant',
        timestamp: new Date(),
        provider: provider.name,
      };

      const updatedMessages = [...newMessages, assistantMessage];
      setMessages(updatedMessages);
      saveMessages(updatedMessages);
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message. Please check your API key and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    Alert.alert(
      'Clear Chat',
      'Are you sure you want to clear all messages?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            setMessages([]);
            saveMessages([]);
          },
        },
      ]
    );
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <MessageBubble message={item} />
  );

  return (
    <View style={styles.container}>
      <KeyboardAwareScrollView
        style={styles.chatContainer}
        contentContainerStyle={styles.chatContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Menu
            visible={showProviderMenu}
            onDismiss={() => setShowProviderMenu(false)}
            anchor={
              <Button
                mode="outlined"
                onPress={() => setShowProviderMenu(true)}
                style={styles.providerButton}
                contentStyle={styles.providerButtonContent}
              >
                {providers.find(p => p.id === currentProvider)?.name || 'Select Provider'}
              </Button>
            }
          >
            {providers.map((provider) => (
              <Menu.Item
                key={provider.id}
                onPress={() => {
                  setCurrentProvider(provider.id);
                  setShowProviderMenu(false);
                }}
                title={provider.name}
                disabled={!provider.enabled}
              />
            ))}
            <Divider />
            <Menu.Item
              onPress={() => {
                setShowProviderMenu(false);
                navigation.navigate('Settings');
              }}
              title="Configure Providers"
            />
          </Menu>
        </View>

        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          style={styles.messagesList}
          contentContainerStyle={styles.messagesContent}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />
      </KeyboardAwareScrollView>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.textInput}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Type your message..."
          multiline
          maxLength={4000}
          disabled={isLoading}
        />
        <Button
          mode="contained"
          onPress={handleSendMessage}
          disabled={!inputText.trim() || isLoading}
          style={styles.sendButton}
          loading={isLoading}
        >
          Send
        </Button>
      </View>

      <FAB
        style={styles.fab}
        icon="cog"
        onPress={() => navigation.navigate('Settings')}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f7f7f8',
  },
  chatContainer: {
    flex: 1,
  },
  chatContent: {
    flexGrow: 1,
  },
  header: {
    padding: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5e5',
  },
  providerButton: {
    alignSelf: 'flex-start',
  },
  providerButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e5e5e5',
    alignItems: 'flex-end',
  },
  textInput: {
    flex: 1,
    marginRight: 12,
    maxHeight: 100,
  },
  sendButton: {
    alignSelf: 'flex-end',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 80,
  },
});

export default ChatScreen;
