import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Home, Bookmark, Settings } from 'lucide-react-native';
import { colors, shadows } from '../styles';

interface BottomMenuProps {
    activeTab?: 'home' | 'saved' | 'settings';
    onTabPress?: (tab: 'home' | 'saved' | 'settings') => void;
}

export function BottomMenu({ activeTab = 'home', onTabPress }: BottomMenuProps) {
    return (
        <View style={styles.container}>
            <View style={styles.content}>
                <TouchableOpacity
                    style={styles.tab}
                    onPress={() => onTabPress?.('home')}
                    activeOpacity={0.7}
                >
                    <Home
                        size={24}
                        color={activeTab === 'home' ? colors.blue[500] : colors.gray[400]}
                        strokeWidth={activeTab === 'home' ? 2.5 : 2}
                    />
                    <Text style={[
                        styles.label,
                        activeTab === 'home' && styles.activeLabel
                    ]}>홈</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.tab}
                    onPress={() => onTabPress?.('saved')}
                    activeOpacity={0.7}
                >
                    <Bookmark
                        size={24}
                        color={activeTab === 'saved' ? colors.blue[500] : colors.gray[400]}
                        strokeWidth={activeTab === 'saved' ? 2.5 : 2}
                    />
                    <Text style={[
                        styles.label,
                        activeTab === 'saved' && styles.activeLabel
                    ]}>저장</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.tab}
                    onPress={() => onTabPress?.('settings')}
                    activeOpacity={0.7}
                >
                    <Settings
                        size={24}
                        color={activeTab === 'settings' ? colors.blue[500] : colors.gray[400]}
                        strokeWidth={activeTab === 'settings' ? 2.5 : 2}
                    />
                    <Text style={[
                        styles.label,
                        activeTab === 'settings' && styles.activeLabel
                    ]}>설정</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'white',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingBottom: Platform.OS === 'ios' ? 34 : 20,
        paddingTop: 16,
        ...shadows.lg,
        shadowOffset: { width: 0, height: -4 },
        zIndex: 10,
    },
    content: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
    },
    tab: {
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 20,
    },
    label: {
        fontSize: 12,
        fontWeight: '500',
        color: colors.gray[400],
    },
    activeLabel: {
        color: colors.blue[500],
        fontWeight: '600',
    },
});
