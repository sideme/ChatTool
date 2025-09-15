import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import {
  Text,
  Card,
  TextInput,
  Button,
  Switch,
  List,
  Divider,
  Title,
  Paragraph,
} from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AIProvider } from '../types';

const SettingsScreen = ({ navigation }: any) => {
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [editingProvider, setEditingProvider] = useState<AIProvider | null>(null);

  useEffect(() => {
    loadProviders();
  }, []);

  const loadProviders = async () => {
    try {
      const storedProviders = await AsyncStorage.getItem('ai_providers');
      if (storedProviders) {
        setProviders(JSON.parse(storedProviders));
      }
    } catch (error) {
      console.error('Error loading providers:', error);
    }
  };

  const saveProviders = async (newProviders: AIProvider[]) => {
    try {
      await AsyncStorage.setItem('ai_providers', JSON.stringify(newProviders));
      setProviders(newProviders);
    } catch (error) {
      console.error('Error saving providers:', error);
      Alert.alert('Error', 'Failed to save settings');
    }
  };

  const updateProvider = (id: string, updates: Partial<AIProvider>) => {
    const newProviders = providers.map(provider =>
      provider.id === id ? { ...provider, ...updates } : provider
    );
    saveProviders(newProviders);
  };

  const handleApiKeyChange = (id: string, apiKey: string) => {
    updateProvider(id, { apiKey });
  };

  const handleToggleEnabled = (id: string, enabled: boolean) => {
    updateProvider(id, { enabled });
  };

  const handleEditProvider = (provider: AIProvider) => {
    setEditingProvider(provider);
  };

  const handleSaveEdit = () => {
    if (editingProvider) {
      updateProvider(editingProvider.id, editingProvider);
      setEditingProvider(null);
    }
  };

  const handleCancelEdit = () => {
    setEditingProvider(null);
  };

  const clearAllData = () => {
    Alert.alert(
      'Clear All Data',
      'This will delete all chat history and settings. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.multiRemove(['ai_providers', 'chat_messages']);
              await loadProviders();
              Alert.alert('Success', 'All data has been cleared');
            } catch (error) {
              Alert.alert('Error', 'Failed to clear data');
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Title style={styles.title}>AI Provider Settings</Title>
        <Paragraph style={styles.subtitle}>
          Configure API keys for different AI providers
        </Paragraph>

        {editingProvider ? (
          <Card style={styles.editCard}>
            <Card.Content>
              <Title>Edit Provider</Title>
              <TextInput
                label="Provider Name"
                value={editingProvider.name}
                onChangeText={(text) =>
                  setEditingProvider({ ...editingProvider, name: text })
                }
                style={styles.input}
              />
              <TextInput
                label="API Key"
                value={editingProvider.apiKey}
                onChangeText={(text) =>
                  setEditingProvider({ ...editingProvider, apiKey: text })
                }
                secureTextEntry
                style={styles.input}
              />
              <TextInput
                label="Base URL"
                value={editingProvider.baseUrl}
                onChangeText={(text) =>
                  setEditingProvider({ ...editingProvider, baseUrl: text })
                }
                style={styles.input}
              />
              <TextInput
                label="Model"
                value={editingProvider.model || ''}
                onChangeText={(text) =>
                  setEditingProvider({ ...editingProvider, model: text })
                }
                style={styles.input}
              />
              <View style={styles.editButtons}>
                <Button mode="outlined" onPress={handleCancelEdit}>
                  Cancel
                </Button>
                <Button mode="contained" onPress={handleSaveEdit}>
                  Save
                </Button>
              </View>
            </Card.Content>
          </Card>
        ) : (
          <>
            {providers.map((provider) => (
              <Card key={provider.id} style={styles.providerCard}>
                <Card.Content>
                  <View style={styles.providerHeader}>
                    <View style={styles.providerInfo}>
                      <Text style={styles.providerName}>{provider.name}</Text>
                      <Text style={styles.providerModel}>
                        {provider.model || 'No model specified'}
                      </Text>
                    </View>
                    <View style={styles.providerActions}>
                      <Switch
                        value={provider.enabled}
                        onValueChange={(value) => handleToggleEnabled(provider.id, value)}
                      />
                    </View>
                  </View>
                  
                  <TextInput
                    label="API Key"
                    value={provider.apiKey}
                    onChangeText={(text) => handleApiKeyChange(provider.id, text)}
                    secureTextEntry
                    style={styles.apiKeyInput}
                    placeholder="Enter your API key"
                  />
                  
                  <View style={styles.providerButtons}>
                    <Button
                      mode="outlined"
                      onPress={() => handleEditProvider(provider)}
                      compact
                    >
                      Edit
                    </Button>
                  </View>
                </Card.Content>
              </Card>
            ))}

            <Card style={styles.dangerCard}>
              <Card.Content>
                <Title style={styles.dangerTitle}>Danger Zone</Title>
                <Paragraph style={styles.dangerText}>
                  Clear all chat history and settings
                </Paragraph>
                <Button
                  mode="outlined"
                  onPress={clearAllData}
                  buttonColor="#ff4444"
                  textColor="#ffffff"
                  style={styles.dangerButton}
                >
                  Clear All Data
                </Button>
              </Card.Content>
            </Card>
          </>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f7f7f8',
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 24,
  },
  providerCard: {
    marginBottom: 16,
  },
  providerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  providerInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  providerModel: {
    fontSize: 14,
    color: '#666',
  },
  providerActions: {
    marginLeft: 16,
  },
  apiKeyInput: {
    marginBottom: 16,
  },
  providerButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  editCard: {
    marginBottom: 16,
  },
  input: {
    marginBottom: 16,
  },
  editButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  dangerCard: {
    marginTop: 24,
    borderColor: '#ff4444',
    borderWidth: 1,
  },
  dangerTitle: {
    color: '#ff4444',
    fontSize: 18,
  },
  dangerText: {
    color: '#666',
    marginBottom: 16,
  },
  dangerButton: {
    alignSelf: 'flex-start',
  },
});

export default SettingsScreen;
