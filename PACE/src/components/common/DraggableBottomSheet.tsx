import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import Reanimated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
    runOnJS,
    SlideInDown,
    SlideOutDown
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

interface DraggableBottomSheetProps {
    children: React.ReactNode;
    onClose: () => void;
    style?: any;
}

export function DraggableBottomSheet({ children, onClose, style }: DraggableBottomSheetProps) {
    const translateY = useSharedValue(0);

    const gesture = Gesture.Pan()
        .onChange((event) => {
            translateY.value = Math.max(0, event.translationY);
        })
        .onEnd(() => {
            if (translateY.value > 100) {
                runOnJS(onClose)();
            } else {
                translateY.value = withSpring(0);
            }
        });

    const rStyle = useAnimatedStyle(() => {
        return {
            transform: [{ translateY: translateY.value }],
        };
    });

    return (
        <GestureDetector gesture={gesture}>
            <Reanimated.View
                style={[style, rStyle]}
                entering={SlideInDown.duration(300)}
                exiting={SlideOutDown.duration(300)}
            >
                {Platform.OS === 'ios' ? (
                    <BlurView intensity={80} tint="light" style={StyleSheet.absoluteFill} />
                ) : (
                    <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255, 255, 255, 0.95)' }]} />
                )}
                <View style={styles.contentContainer}>
                    {children}
                </View>
            </Reanimated.View>
        </GestureDetector>
    );
}

const styles = StyleSheet.create({
    contentContainer: {
        padding: 20,
        paddingTop: 12,
        backgroundColor: Platform.OS === 'android' ? 'transparent' : 'rgba(255,255,255,0.5)', // Slight tint for iOS
    },
});
