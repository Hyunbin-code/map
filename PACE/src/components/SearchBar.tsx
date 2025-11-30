import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, LayoutAnimation, Platform, UIManager, FlatList } from 'react-native';
import { Search, MapPin, Navigation, Clock } from 'lucide-react-native';
import { BlurView } from 'expo-blur';
import { colors, shadows, borderRadius } from '../styles';
import KakaoMapService from '../services/KakaoMapService';

if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

import { useTheme } from '../styles/theme';
import { useStore } from '../stores/useStore';

interface SearchBarProps {
  onSearch: (query: { from: string; to: string }) => void;
  onExpandChange?: (expanded: boolean) => void;
}


export function SearchBar({ onSearch, onExpandChange }: SearchBarProps) {
  const theme = useTheme();
  const { searchHistory, addSearchHistory, removeSearchHistory, userLocation } = useStore();
  const [isExpanded, setIsExpanded] = useState(false);
  const [from, setFrom] = useState('현재 위치');
  const [to, setTo] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [activeInput, setActiveInput] = useState<'from' | 'to' | null>(null);

  const toggleExpand = (expanded: boolean) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsExpanded(expanded);
    onExpandChange?.(expanded);
    if (!expanded) {
      setSuggestions([]);
      setActiveInput(null);
    }
  };

  const handleSearch = () => {
    if (from && to) {
      onSearch({ from, to });
      if (from !== '현재 위치') addSearchHistory(from, to);
      else addSearchHistory('', to); // Store only destination if from is current location
      toggleExpand(false);
    }
  };

  const handleHistoryClick = (historyItem: { to: string }) => {
    setTo(historyItem.to);
    // Auto search if from is set (default is '현재 위치')
    if (from) {
      onSearch({ from, to: historyItem.to });
      toggleExpand(false);
    }
  };

  const fetchSuggestions = async (text: string) => {
    if (!text || text.length < 2) {
      setSuggestions([]);
      return;
    }

    try {
      const results = await KakaoMapService.searchKeyword(
        text,
        userLocation?.longitude,
        userLocation?.latitude
      );
      setSuggestions(results);
    } catch (error) {
      console.error('Error fetching suggestions:', error);
    }
  };

  const handleInputChange = (text: string, type: 'from' | 'to') => {
    if (type === 'from') setFrom(text);
    else setTo(text);

    setActiveInput(type);
    fetchSuggestions(text);
  };

  const handleSuggestionSelect = (place: any) => {
    if (activeInput === 'from') {
      setFrom(place.place_name);
    } else {
      setTo(place.place_name);
    }
    setSuggestions([]);
    setActiveInput(null);
  };

  if (!isExpanded) {
    return (
      <View style={styles.container}>
        <TouchableOpacity
          onPress={() => toggleExpand(true)}
          style={[styles.searchButton, { backgroundColor: theme.glass.background }]}
          activeOpacity={0.9}
        >
          <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
          <View style={styles.searchContent}>
            <Search size={20} color={theme.textTertiary} />
            <Text style={[styles.searchPlaceholder, { color: theme.textTertiary }]}>목적지를 검색하세요</Text>
          </View>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.expandedCard, { backgroundColor: theme.surface }]}>
        {Platform.OS === 'ios' && (
          <BlurView intensity={90} tint="light" style={StyleSheet.absoluteFill} />
        )}

        {/* Search inputs */}
        <View style={styles.inputsContainer}>
          <View style={styles.inputRow}>
            <View style={[styles.iconCircle, { backgroundColor: theme.secondary + '20' }]}>
              <Navigation size={16} color={theme.secondary} />
            </View>
            <TextInput
              placeholder="출발지 (현재 위치)"
              value={from}
              onChangeText={(text) => handleInputChange(text, 'from')}
              onFocus={() => setActiveInput('from')}
              style={[styles.input, { color: theme.textPrimary }]}
              placeholderTextColor={theme.textTertiary}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          <View style={styles.inputRow}>
            <View style={[styles.iconCircle, { backgroundColor: theme.primary + '20' }]}>
              <MapPin size={16} color={theme.primary} />
            </View>
            <TextInput
              placeholder="도착지"
              value={to}
              onChangeText={(text) => handleInputChange(text, 'to')}
              onFocus={() => setActiveInput('to')}
              onSubmitEditing={handleSearch}
              style={[styles.input, { color: theme.textPrimary }]}
              autoFocus
              placeholderTextColor={theme.textTertiary}
            />
          </View>
        </View>

        {/* Suggestions List */}
        {suggestions.length > 0 && (
          <View style={[styles.suggestionsList, { borderTopColor: theme.border }]}>
            {suggestions.slice(0, 5).map((item, index) => (
              <TouchableOpacity
                key={item.id || index}
                style={styles.suggestionItem}
                onPress={() => handleSuggestionSelect(item)}
              >
                <MapPin size={16} color={theme.textTertiary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.suggestionName, { color: theme.textPrimary }]}>
                    {item.place_name.replace(new RegExp(`(${activeInput === 'from' ? from : to})`, 'gi'), (match: string) => match)}
                  </Text>
                  <Text style={[styles.suggestionAddress, { color: theme.textSecondary }]}>{item.address_name}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Recent searches (only if no suggestions) */}
        {suggestions.length === 0 && (!to || searchHistory.length > 0) && (
          <View style={[styles.recentSection, { borderTopColor: theme.border }]}>
            <View style={styles.recentHeader}>
              <Clock size={16} color={theme.textTertiary} />
              <Text style={[styles.recentTitle, { color: theme.textTertiary }]}>최근 검색</Text>
            </View>
            <View>
              {searchHistory.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => handleHistoryClick(item)}
                  style={[styles.recentItem, { backgroundColor: theme.surfaceHighlight }]}
                >
                  <View style={styles.recentItemRow}>
                    <Text style={[styles.recentText, { color: theme.textPrimary }]}>{item.to}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Action buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            onPress={() => {
              toggleExpand(false);
              setFrom('현재 위치');
              setTo('');
              setSuggestions([]);
            }}
            style={[styles.cancelButton, { backgroundColor: theme.surfaceHighlight }]}
          >
            <Text style={[styles.cancelButtonText, { color: theme.textSecondary }]}>취소</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleSearch}
            disabled={!from && !to} // Allow search if at least one field is filled (logic might vary)
            style={[
              styles.searchActionButton,
              { backgroundColor: theme.primary },
              (!from || !to) && { backgroundColor: theme.border }
            ]}
          >
            <Text style={[
              styles.searchActionButtonText,
              { color: colors.white },
              (!from || !to) && { color: theme.textTertiary }
            ]}>
              검색
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingHorizontal: 16,
  },
  searchButton: {
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: Platform.OS === 'android' ? 'rgba(255, 255, 255, 0.95)' : 'transparent',
    ...shadows.sm,
  },
  searchContent: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  searchPlaceholder: {
    color: colors.gray[500],
    flex: 1,
    fontSize: 17,
    fontWeight: '500',
  },
  expandedCard: {
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: Platform.OS === 'android' ? 'rgba(255, 255, 255, 0.98)' : 'transparent',
    ...shadows.lg,
  },
  inputsContainer: {
    padding: 20,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    color: colors.gray[800],
    fontSize: 17,
  },
  divider: {
    height: 1,
    backgroundColor: colors.gray[100],
    marginVertical: 12,
    marginLeft: 44,
  },
  suggestionsList: {
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 12,
  },
  suggestionName: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  suggestionAddress: {
    fontSize: 13,
  },
  recentSection: {
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  recentTitle: {
    color: colors.gray[500],
    fontSize: 15,
    fontWeight: '600',
  },
  recentItem: {
    width: '100%',
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(249, 250, 251, 0.5)',
    marginBottom: 8,
  },
  recentItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  recentText: {
    color: colors.gray[800],
    fontSize: 15,
  },
  actionButtons: {
    padding: 20,
    paddingTop: 8,
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: colors.gray[100],
    alignItems: 'center',
  },
  cancelButtonText: {
    color: colors.gray[700],
    fontWeight: '600',
    fontSize: 16,
  },
  searchActionButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: colors.blue[600],
    alignItems: 'center',
  },
  searchActionButtonText: {
    color: colors.white,
    fontWeight: '600',
    fontSize: 16,
  },
});
