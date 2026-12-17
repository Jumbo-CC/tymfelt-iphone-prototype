import React, {useEffect, useMemo, useRef} from 'react';
import {Animated, PanResponder, Platform, Pressable, StyleSheet, View} from 'react-native';
import type {StyleProp, ViewStyle} from 'react-native';
import {Image} from 'expo-image';
import {colors} from './components';

const actionWidth = 64;
const web = Platform.OS === 'web';
const trashIcon = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M9 6V3h6v3M6 6l1 14h10l1-14M10 10v6m4-6v6"/></svg>'
);

type Props = {
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

export default function SwipeActivityRow({name, open, onOpenChange, onEdit, onDelete, style, children}: Props) {
  const translateX = useRef(new Animated.Value(0)).current;
  const gestureStart = useRef(0);
  const deleteTap = useRef<{x: number; y: number} | null>(null);
  const deleteRequested = useRef(false);
  const latest = useRef({open, onOpenChange});
  latest.current = {open, onOpenChange};

  const pan = useMemo(() => {
    const offset = (dx: number) => Math.max(-actionWidth, Math.min(0, gestureStart.current + dx));
    const settle = (open: boolean) => {
      Animated.timing(translateX, {toValue: open ? -actionWidth : 0, duration: 150, useNativeDriver: true}).start();
    };
    return PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, {dx, dy}) =>
        Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.25 && (dx < 0 || latest.current.open),
      onPanResponderGrant: () => {
        translateX.stopAnimation();
        gestureStart.current = latest.current.open ? -actionWidth : 0;
      },
      onPanResponderMove: (_, {dx}) => translateX.setValue(offset(dx)),
      onPanResponderRelease: (_, {dx}) => {
        const next = offset(dx) < -actionWidth / 2;
        latest.current.onOpenChange(next);
        settle(next);
      },
      onPanResponderTerminate: () => settle(latest.current.open),
    });
  }, [translateX]);

  useEffect(() => {
    if (!open) deleteRequested.current = false;
    const animation = Animated.timing(translateX, {
      toValue: open ? -actionWidth : 0, duration: 150, useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [open, translateX]);

  function requestDelete() {
    if (!open || deleteRequested.current) return;
    deleteRequested.current = true;
    onDelete();
  }
  function isTap(x: number, y: number) {
    const start = deleteTap.current;
    return start !== null && Math.hypot(x - start.x, y - start.y) < 10;
  }

  return <View style={s.container}>
    <Pressable accessibilityRole="button" accessibilityLabel={'Delete ' + name}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'} accessibilityElementsHidden={!open}
      aria-hidden={!open} disabled={!open} focusable={open} onPress={requestDelete}
      onTouchStart={web ? ({nativeEvent}) => {
        const touch = nativeEvent.touches[0];
        deleteTap.current = nativeEvent.touches.length === 1 ? {x: touch.pageX, y: touch.pageY} : null;
      } : undefined}
      onTouchMove={web ? ({nativeEvent}) => {
        const touch = nativeEvent.touches[0];
        if (!touch || !isTap(touch.pageX, touch.pageY)) deleteTap.current = null;
      } : undefined}
      onTouchCancel={web ? () => {deleteTap.current = null;} : undefined}
      onTouchEnd={web ? event => {
        const touch = event.nativeEvent.changedTouches[0];
        const tapped = touch && isTap(touch.pageX, touch.pageY);
        deleteTap.current = null;
        // Some browsers suppress the click immediately after a swipe.
        if (tapped) {
          event.preventDefault();
          requestDelete();
        }
      } : undefined}
      style={[s.delete, web && ({touchAction: 'manipulation'} as ViewStyle)]}>
      <Image source={{uri: trashIcon}} style={s.icon} accessible={false}/>
    </Pressable>
    <Animated.View {...pan.panHandlers} style={[
      web && ({touchAction: 'pan-y', userSelect: 'none'} as ViewStyle),
      {transform: [{translateX}]},
    ]}>
      <Pressable accessibilityRole="button" accessibilityLabel={'Edit ' + name} onPress={onEdit}
        style={({pressed}) => [s.foreground, style, pressed && s.pressed]}>
        {children}
      </Pressable>
    </Animated.View>
  </View>;
}

const s = StyleSheet.create({
  container: {overflow: 'hidden'},
  foreground: {backgroundColor: colors.surface},
  pressed: {backgroundColor: '#292929'},
  delete: {position: 'absolute', right: 0, top: 0, bottom: 0, width: actionWidth, alignItems: 'center', justifyContent: 'center', backgroundColor: '#A72932'},
  icon: {width: 23, height: 23},
});
