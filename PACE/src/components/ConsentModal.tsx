import React, { useState } from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet, ScrollView, Switch, Alert } from 'react-native';
import { Check, ChevronRight, Shield, MapPin, BarChart2 } from 'lucide-react-native';
import { colors, borderRadius, shadows } from '../styles';

interface ConsentModalProps {
    visible: boolean;
    onComplete: (consents: {
        terms: boolean;
        location: boolean;
        privacy: boolean;
        marketing: boolean;
        analytics: boolean;
    }) => void;
}

export const ConsentModal: React.FC<ConsentModalProps> = ({ visible, onComplete }) => {
    const [consents, setConsents] = useState({
        terms: false,
        location: false,
        privacy: false,
        marketing: false,
        analytics: false,
    });

    const [expandedItem, setExpandedItem] = useState<string | null>(null);

    const toggleConsent = (key: keyof typeof consents) => {
        setConsents(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const handleAllAgree = () => {
        const allTrue = !Object.values(consents).every(v => v);
        setConsents({
            terms: allTrue,
            location: allTrue,
            privacy: allTrue,
            marketing: allTrue,
            analytics: allTrue,
        });
    };

    const handleConfirm = () => {
        if (!consents.terms || !consents.location || !consents.privacy) {
            Alert.alert('알림', '필수 항목에 모두 동의해야 서비스를 이용할 수 있습니다.');
            return;
        }
        onComplete(consents);
    };

    const ConsentItem = ({
        id,
        label,
        required,
        icon: Icon,
        description
    }: {
        id: keyof typeof consents,
        label: string,
        required: boolean,
        icon: any,
        description: string
    }) => (
        <View style={styles.itemContainer}>
            <TouchableOpacity
                style={styles.itemHeader}
                onPress={() => setExpandedItem(expandedItem === id ? null : id)}
            >
                <View style={styles.iconBox}>
                    <Icon size={20} color={colors.gray[600]} />
                </View>
                <View style={styles.itemTextContainer}>
                    <View style={styles.labelRow}>
                        <Text style={[styles.requiredBadge, { color: required ? colors.blue[600] : colors.gray[500] }]}>
                            {required ? '[필수]' : '[선택]'}
                        </Text>
                        <Text style={styles.label}>{label}</Text>
                    </View>
                </View>
                <Switch
                    value={consents[id]}
                    onValueChange={() => toggleConsent(id)}
                    trackColor={{ false: colors.gray[200], true: colors.blue[500] }}
                />
            </TouchableOpacity>
            {expandedItem === id && (
                <View style={styles.descriptionBox}>
                    <Text style={styles.description}>{description}</Text>
                    <TouchableOpacity style={styles.detailLink}>
                        <Text style={styles.detailLinkText}>전문 보기</Text>
                        <ChevronRight size={14} color={colors.gray[500]} />
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );

    return (
        <Modal visible={visible} animationType="slide" transparent={false}>
            <View style={styles.container}>
                <View style={styles.header}>
                    <Text style={styles.title}>PACE 시작하기</Text>
                    <Text style={styles.subtitle}>
                        더 나은 이동 경험을 위해{'\n'}
                        다음 권한들의 허용이 필요합니다.
                    </Text>
                </View>

                <ScrollView style={styles.content}>
                    <TouchableOpacity style={styles.allAgreeButton} onPress={handleAllAgree}>
                        <View style={[styles.checkbox, Object.values(consents).every(v => v) && styles.checkboxChecked]}>
                            <Check size={16} color="#fff" />
                        </View>
                        <Text style={styles.allAgreeText}>약관 전체 동의</Text>
                    </TouchableOpacity>

                    <View style={styles.divider} />

                    <ConsentItem
                        id="terms"
                        label="서비스 이용약관"
                        required={true}
                        icon={Shield}
                        description="PACE 서비스의 이용 조건 및 절차, 이용자와 회사의 권리, 의무, 책임사항 등을 규정합니다."
                    />
                    <ConsentItem
                        id="privacy"
                        label="개인정보 처리방침"
                        required={true}
                        icon={Shield}
                        description="회원님의 소중한 개인정보를 안전하게 처리하고 보호하는 방법에 대한 내용을 담고 있습니다."
                    />
                    <ConsentItem
                        id="location"
                        label="위치기반 서비스 이용약관"
                        required={true}
                        icon={MapPin}
                        description="현재 위치를 기반으로 최적의 경로와 출발 시간을 계산하기 위해 위치 정보를 사용합니다."
                    />
                    <ConsentItem
                        id="analytics"
                        label="서비스 품질 향상을 위한 데이터 수집"
                        required={false}
                        icon={BarChart2}
                        description="익명화된 이동 패턴 데이터를 분석하여 예측 정확도를 높이고 혼잡도 정보를 개선합니다."
                    />
                    <ConsentItem
                        id="marketing"
                        label="마케팅 정보 수신 동의"
                        required={false}
                        icon={Shield}
                        description="새로운 기능 업데이트, 이벤트 등 유용한 소식을 푸시 알림으로 받아보실 수 있습니다."
                    />
                </ScrollView>

                <View style={styles.footer}>
                    <TouchableOpacity
                        style={[
                            styles.confirmButton,
                            (!consents.terms || !consents.location || !consents.privacy) && styles.disabledButton
                        ]}
                        onPress={handleConfirm}
                        disabled={!consents.terms || !consents.location || !consents.privacy}
                    >
                        <Text style={styles.confirmButtonText}>동의하고 시작하기</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
        paddingTop: 60,
    },
    header: {
        paddingHorizontal: 24,
        marginBottom: 30,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: colors.gray[900],
        marginBottom: 10,
    },
    subtitle: {
        fontSize: 16,
        color: colors.gray[600],
        lineHeight: 24,
    },
    content: {
        flex: 1,
        paddingHorizontal: 24,
    },
    allAgreeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        backgroundColor: colors.gray[50],
        borderRadius: 12,
        paddingHorizontal: 16,
        marginBottom: 20,
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: colors.gray[300],
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
        backgroundColor: '#fff',
    },
    checkboxChecked: {
        backgroundColor: colors.blue[500],
        borderColor: colors.blue[500],
    },
    allAgreeText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: colors.gray[900],
    },
    divider: {
        height: 1,
        backgroundColor: colors.gray[100],
        marginBottom: 20,
    },
    itemContainer: {
        marginBottom: 16,
    },
    itemHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    iconBox: {
        width: 32,
        height: 32,
        borderRadius: 8,
        backgroundColor: colors.gray[50],
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    itemTextContainer: {
        flex: 1,
        marginRight: 10,
    },
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
    },
    requiredBadge: {
        fontSize: 14,
        fontWeight: 'bold',
        marginRight: 6,
    },
    label: {
        fontSize: 15,
        color: colors.gray[800],
    },
    descriptionBox: {
        marginTop: 10,
        paddingLeft: 44,
        paddingRight: 10,
    },
    description: {
        fontSize: 13,
        color: colors.gray[500],
        lineHeight: 18,
        marginBottom: 8,
    },
    detailLink: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    detailLinkText: {
        fontSize: 12,
        color: colors.gray[500],
        marginRight: 4,
        textDecorationLine: 'underline',
    },
    footer: {
        padding: 24,
        paddingBottom: 40,
        borderTopWidth: 1,
        borderTopColor: colors.gray[100],
    },
    confirmButton: {
        backgroundColor: colors.blue[500],
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
        ...shadows.md,
    },
    disabledButton: {
        backgroundColor: colors.gray[300],
        shadowOpacity: 0,
    },
    confirmButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
});
