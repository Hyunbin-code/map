```typescript
import React, { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, Text, StyleSheet, Switch, TouchableOpacity, ScrollView, Alert, TextInput, Platform, Linking } from 'react-native';
import { useStore } from '../stores/useStore';
import { colors, shadows, borderRadius, gradients } from '../styles';
import { useTheme } from '../styles/theme';
import { ArrowLeft, Map as MapIcon, Smartphone, Moon, Star, Plus, Trash2, Home, Briefcase, Battery, Search, Footprints, ChevronRight, Zap, Coffee, Share2, Award } from 'lucide-react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import HapticService from '../services/HapticService';
import { OnboardingSpeed } from '../components/OnboardingSpeed';
import { Modal } from 'react-native';
import { ExcuseGenerator } from '../components/ExcuseGenerator';

interface SettingsScreenProps {
    navigation: any;
}

export const SettingsScreen = () => {
    const theme = useTheme();
    const {
        userSpeed,
        setUserSpeed,
        hapticsEnabled,
        setHapticsEnabled,
        darkMode,
        setDarkMode,
        batterySaverMode,
        setBatterySaverMode,
        totalTimeSavedMinutes,
        getWalkingSpeed,
    } = useStore();

    const [newFavoriteName, setNewFavoriteName] = useState('');
    const [isAddingFavorite, setIsAddingFavorite] = useState(false);
    const [showSpeedMeasurement, setShowSpeedMeasurement] = useState(false);
    const [smartAutoEnabled, setSmartAutoEnabled] = useState(true);
    const [showExcuseModal, setShowExcuseModal] = useState(false);

    const handleBack = () => {
        HapticService.light();
        navigation.goBack();
    };

    const handleToggleHaptics = (value: boolean) => {
        setHapticsEnabled(value);
        if (value) HapticService.success();
    };

    const handleToggleDarkMode = (value: boolean) => {
        setDarkMode(value);
        HapticService.light();
    };

    const handleToggleBatterySaver = (value: boolean) => {
        setBatterySaverMode(value);
        HapticService.light();
    };

    const handleSetMapType = (type: 'standard' | 'satellite' | 'hybrid') => {
        setMapType(type);
        HapticService.medium();
    };

    const handleAddFavorite = () => {
        if (!newFavoriteName.trim()) {
            Alert.alert('알림', '장소 이름을 입력해주세요.');
            return;
        }

        addFavorite({
            name: newFavoriteName,
            address: '서울특별시 강남구 테헤란로 123', // 임시 주소
            latitude: 37.4979, // 임시 좌표 (강남역)
            longitude: 127.0276,
            icon: '📍',
        });

        setNewFavoriteName('');
        setIsAddingFavorite(false);
        HapticService.success();
    };

    const handleDeleteFavorite = (id: string) => {
        Alert.alert('삭제 확인', '이 즐겨찾기를 삭제하시겠습니까?', [
            { text: '취소', style: 'cancel' },
            {
                text: '삭제',
                style: 'destructive',
                onPress: () => {
                    removeFavorite(id);
                    HapticService.medium();
                },
            },
        ]);
    };

    const handleSpeedComplete = (speed: number) => {
        setUserSpeed(speed);
        setShowSpeedMeasurement(false);
        HapticService.success();
        Alert.alert('완료', `보행 속도가 ${ speed } m / s로 설정되었습니다.`);
    };

    const handleBuyCoffee = () => {
        Linking.openURL('https://www.buymeacoffee.com/timeright');
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            {!darkMode && (
                <LinearGradient
                    colors={gradients.background}
                    style={StyleSheet.absoluteFill}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                />
            )}

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={handleBack} style={styles.backButton}>
                    <ArrowLeft size={24} color={theme.textPrimary} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>설정</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                {/* Gamification Section */}
                <View style={[styles.card, { backgroundColor: colors.blue[50], marginBottom: 24, alignItems: 'center', padding: 20 }]}>
                    <Award size={32} color={colors.blue[600]} style={{ marginBottom: 10 }} />
                    <Text style={{ color: colors.gray[600], fontSize: 14, marginBottom: 4 }}>이번 달 절약한 시간</Text>
                    <Text style={{ fontSize: 32, fontWeight: 'bold', color: colors.blue[600] }}>{totalTimeSavedMinutes}분</Text>
                    <Text style={{ fontSize: 12, color: colors.gray[500], marginTop: 8 }}>넷플릭스 드라마 1편 볼 시간이에요! 🍿</Text>
                </View>

                {/* Smart Auto Toggle */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.textTertiary }]}>기본 설정</Text>
                    <View style={[styles.card, { backgroundColor: theme.surface }]}>
                        <View style={styles.row}>
                            <View style={[styles.rowIcon, { backgroundColor: theme.background }]}>
                                <Zap size={20} color={colors.blue[500]} />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={[styles.rowLabel, { color: theme.textPrimary }]}>Smart Auto</Text>
                                <Text style={{ fontSize: 12, color: theme.textSecondary, marginTop: 2 }}>
                                    복잡한 설정은 앱이 알아서 합니다
                                </Text>
                            </View>
                            <Switch
                                value={smartAutoEnabled}
                                onValueChange={(val) => {
                                    setSmartAutoEnabled(val);
                                    HapticService.light();
                                }}
                                trackColor={{ false: theme.border, true: theme.primary }}
                            />
                        </View>

                        {!smartAutoEnabled && (
                            <>
                                <View style={[styles.divider, { backgroundColor: theme.surfaceHighlight }]} />
                                <View style={styles.row}>
                                    <View style={[styles.rowIcon, { backgroundColor: theme.background }]}>
                                        <Smartphone size={20} color={theme.primary} />
                                    </View>
                                    <Text style={[styles.rowLabel, { color: theme.textPrimary }]}>햅틱 피드백</Text>
                                    <Switch
                                        value={hapticsEnabled}
                                        onValueChange={handleToggleHaptics}
                                        trackColor={{ false: theme.border, true: theme.primary }}
                                    />
                                </View>
                                <View style={[styles.divider, { backgroundColor: theme.surfaceHighlight }]} />
                                <View style={styles.row}>
                                    <View style={[styles.rowIcon, { backgroundColor: theme.background }]}>
                                        <Moon size={20} color={colors.purple[600]} />
                                    </View>
                                    <Text style={[styles.rowLabel, { color: theme.textPrimary }]}>다크 모드</Text>
                                    <Switch
                                        value={darkMode}
                                        onValueChange={handleToggleDarkMode}
                                        trackColor={{ false: theme.border, true: colors.purple[600] }}
                                    />
                                </View>
                                <View style={[styles.divider, { backgroundColor: theme.surfaceHighlight }]} />
                                <View style={styles.row}>
                                    <View style={[styles.rowIcon, { backgroundColor: theme.background }]}>
                                        <Battery size={20} color={colors.green[500]} />
                                    </View>
                                    <Text style={[styles.rowLabel, { color: theme.textPrimary }]}>배터리 절약 모드</Text>
                                    <Switch
                                        value={batterySaverMode}
                                        onValueChange={handleToggleBatterySaver}
                                        trackColor={{ false: theme.border, true: colors.green[600] }}
                                    />
                                </View>
                                <View style={[styles.divider, { backgroundColor: theme.surfaceHighlight }]} />
                                <TouchableOpacity
                                    style={styles.row}
                                    onPress={() => setShowSpeedMeasurement(true)}
                                >
                                    <View style={[styles.rowIcon, { backgroundColor: theme.background }]}>
                                        <Footprints size={20} color={colors.blue[500]} />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={[styles.rowLabel, { color: theme.textPrimary }]}>보행 속도 재측정</Text>
                                        <Text style={{ fontSize: 12, color: theme.textSecondary, marginTop: 2 }}>
                                            현재: {getWalkingSpeed() || 1.2} m/s
                                        </Text>
                                    </View>
                                    <ChevronRight size={20} color={theme.textTertiary} />
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
                </View>

                {/* Indie Hacker Features */}
                <View style={styles.section}>
                    <Text style={[styles.sectionTitle, { color: theme.textTertiary }]}>실험실 & 소통</Text>
                    <View style={[styles.card, { backgroundColor: theme.surface }]}>
                        <TouchableOpacity
                            style={styles.row}
                            onPress={() => setShowExcuseModal(true)}
                        >
                            <View style={[styles.rowIcon, { backgroundColor: theme.background }]}>
                                <Share2 size={20} color={colors.purple[500]} />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={[styles.rowLabel, { color: theme.textPrimary }]}>지각 핑계 생성기 (Test)</Text>
                            </View>
                            <ChevronRight size={20} color={theme.textTertiary} />
                        </TouchableOpacity>

                        <View style={[styles.divider, { backgroundColor: theme.surfaceHighlight }]} />

                        <TouchableOpacity
                            style={styles.row}
                            onPress={handleBuyCoffee}
                        >
                            <View style={[styles.rowIcon, { backgroundColor: theme.background }]}>
                                <Coffee size={20} color={colors.yellow[600]} />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={[styles.rowLabel, { color: theme.textPrimary }]}>개발자에게 커피 사주기</Text>
                                <Text style={{ fontSize: 12, color: theme.textSecondary, marginTop: 2 }}>
                                    밤샘 코딩의 원동력이 됩니다 ☕️
                                </Text>
                            </View>
                            <ChevronRight size={20} color={theme.textTertiary} />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Favorites Settings (Only show if Smart Auto is off or if user wants to manage) */}
                {!smartAutoEnabled && (
                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Text style={[styles.sectionTitle, { color: theme.textTertiary }]}>즐겨찾기</Text>
                            <TouchableOpacity
                                onPress={() => {
                                    setIsAddingFavorite(!isAddingFavorite);
                                    HapticService.light();
                                }}
                                style={styles.addButton}
                            >
                                <Plus size={20} color={theme.primary} />
                            </TouchableOpacity>
                        </View>

                        {isAddingFavorite && (
                            <View style={[styles.card, styles.addFavoriteCard, { backgroundColor: theme.surface }]}>
                                <TextInput
                                    style={[styles.input, { backgroundColor: theme.background, color: theme.textPrimary }]}
                                    placeholder="장소 이름 (예: 헬스장)"
                                    placeholderTextColor={theme.textTertiary}
                                    value={newFavoriteName}
                                    onChangeText={setNewFavoriteName}
                                    autoFocus
                                />
                                <TouchableOpacity onPress={handleAddFavorite} style={[styles.saveButton, { backgroundColor: theme.primary }]}>
                                    <Text style={styles.saveButtonText}>저장</Text>
                                </TouchableOpacity>
                            </View>
                        )}

                        <View style={[styles.card, { backgroundColor: theme.surface }]}>
                            {favorites.length === 0 ? (
                                <View style={styles.emptyState}>
                                    <Text style={[styles.emptyStateText, { color: theme.textTertiary }]}>저장된 즐겨찾기가 없습니다.</Text>
                                </View>
                            ) : (
                                favorites.map((fav, index) => (
                                    <View key={fav.id}>
                                        <View style={styles.favoriteRow}>
                                            <View style={[styles.favoriteIcon, { backgroundColor: theme.background }]}>
                                                <Text style={{ fontSize: 18 }}>{fav.icon}</Text>
                                            </View>
                                            <View style={styles.favoriteInfo}>
                                                <Text style={[styles.favoriteName, { color: theme.textPrimary }]}>{fav.name}</Text>
                                                <Text style={[styles.favoriteAddress, { color: theme.textSecondary }]}>{fav.address}</Text>
                                            </View>
                                            <TouchableOpacity
                                                onPress={() => handleDeleteFavorite(fav.id)}
                                                style={styles.deleteButton}
                                            >
                                                <Trash2 size={18} color={theme.error} />
                                            </TouchableOpacity>
                                        </View>
                                        {index < favorites.length - 1 && <View style={[styles.divider, { backgroundColor: theme.surfaceHighlight }]} />}
                                    </View>
                                ))
                            )}
                        </View>
                    </View>
                )}

                <View style={{ marginTop: 40, alignItems: 'center', marginBottom: 20 }}>
                    <TouchableOpacity
                        onPress={() => {
                            Alert.alert('앱 초기화', '모든 데이터를 삭제하고 앱을 초기화하시겠습니까?', [
                                { text: '취소', style: 'cancel' },
                                {
                                    text: '초기화',
                                    style: 'destructive',
                                    onPress: async () => {
                                        await AsyncStorage.clear();
                                        // DevSettings module is available in development builds
                                        const { NativeModules } = require('react-native');
                                        if (NativeModules.DevSettings) {
                                            NativeModules.DevSettings.reload();
                                        } else {
                                            Alert.alert('알림', '데이터가 삭제되었습니다. 앱을 종료하고 다시 실행해주세요.');
                                        }
                                    }
                                }
                            ]);
                        }}
                        style={{ marginBottom: 16, padding: 8 }}
                    >
                        <Text style={{ color: colors.red[500], fontSize: 12, textDecorationLine: 'underline' }}>앱 데이터 초기화 (개발용)</Text>
                    </TouchableOpacity>
                    <Text style={{ color: colors.gray[400], fontSize: 12 }}>PACE v1.0.0</Text>
                    <Text style={{ color: colors.gray[300], fontSize: 10, marginTop: 4 }}>Made with ❤️ by Indie Developer</Text>
                </View>
            </ScrollView>

            <Modal
                visible={showSpeedMeasurement}
                animationType="slide"
                presentationStyle="pageSheet"
            >
                <OnboardingSpeed onComplete={handleSpeedComplete} />
            </Modal>

            <ExcuseGenerator
                visible={showExcuseModal}
                onClose={() => setShowExcuseModal(false)}
                delayMinutes={15}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.gray[50],
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 60 : 20,
        paddingBottom: 20,
    },
    backButton: {
        padding: 8,
        marginLeft: -8,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.gray[900],
    },
    content: {
        padding: 20,
        paddingBottom: 40,
    },
    section: {
        marginBottom: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.gray[500],
        marginBottom: 8,
        marginLeft: 4,
    },
    card: {
        backgroundColor: colors.white,
        borderRadius: borderRadius.xl,
        ...shadows.sm,
        overflow: 'hidden',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        justifyContent: 'space-between',
    },
    rowIcon: {
        width: 32,
        height: 32,
        borderRadius: 8,
        backgroundColor: colors.gray[50],
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    rowLabel: {
        flex: 1,
        fontSize: 16,
        color: colors.gray[900],
    },
    divider: {
        height: 1,
        backgroundColor: colors.gray[100],
        marginLeft: 60,
    },
    addButton: {
        padding: 4,
    },
    addFavoriteCard: {
        marginBottom: 12,
        padding: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    input: {
        flex: 1,
        height: 40,
        backgroundColor: colors.gray[50],
        borderRadius: borderRadius.md,
        paddingHorizontal: 12,
        fontSize: 16,
    },
    saveButton: {
        backgroundColor: colors.blue[500],
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: borderRadius.md,
    },
    saveButtonText: {
        color: colors.white,
        fontWeight: '600',
    },
    emptyState: {
        padding: 24,
        alignItems: 'center',
    },
    emptyStateText: {
        color: colors.gray[400],
        fontSize: 14,
    },
    favoriteRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    favoriteIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.gray[50],
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    favoriteInfo: {
        flex: 1,
    },
    favoriteName: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.gray[900],
        marginBottom: 2,
    },
    favoriteAddress: {
        fontSize: 12,
        color: colors.gray[500],
    },
    deleteButton: {
        padding: 8,
    },
});
