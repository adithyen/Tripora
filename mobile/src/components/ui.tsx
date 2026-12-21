import React from "react";
import {
  ActivityIndicator,
  ColorValue,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextProps,
  TextInput,
  TextInputProps,
  useColorScheme,
  View,
  ViewStyle,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStore } from "../data/store";
export const light = {
  bg: "#F7F8F5",
  card: "#FFFFFF",
  ink: "#192D28",
  muted: "#66746D",
  line: "#E3E9E2",
  green: "#286249",
  soft: "#E9F1E8",
  accent: "#E9B86E",
  danger: "#AC3F34",
};
const dark = {
  bg: "#111C18",
  card: "#1B2A23",
  ink: "#F1F5EF",
  muted: "#A9B9AF",
  line: "#33443A",
  green: "#9CD1B0",
  soft: "#263F30",
  accent: "#E9B86E",
  danger: "#FFAAA1",
};
export function useColors() {
  const { state } = useStore();
  const system = useColorScheme();
  return state.settings.theme === "dark" ||
    (state.settings.theme === "system" && system === "dark")
    ? dark
    : light;
}
export function Txt({
  children,
  size = 15,
  bold = false,
  muted = false,
  style,
  ...props
}: TextProps & {
  children: React.ReactNode;
  size?: number;
  bold?: boolean;
  muted?: boolean;
}) {
  const c = useColors();
  return (
    <Text
      {...props}
      style={[
        {
          color: muted ? c.muted : c.ink,
          fontSize: size,
          fontWeight: bold ? "600" : "400",
          lineHeight: size * 1.45,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export type IconName = React.ComponentProps<typeof Ionicons>["name"];
export function Icon({
  name,
  color,
  size = 22,
}: {
  name: IconName;
  color?: ColorValue | null;
  size?: number;
}) {
  const c = useColors();
  return (
    <Ionicons
      name={name}
      size={size}
      color={typeof color === "number" ? c.green : color || c.green}
    />
  );
}
export function Button({
  title,
  onPress,
  icon,
  secondary = false,
  danger = false,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  icon?: IconName;
  secondary?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 48,
          paddingHorizontal: 18,
          paddingVertical: 12,
          borderRadius: 14,
          backgroundColor: secondary ? c.soft : danger ? c.danger : c.green,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          opacity: disabled ? 0.4 : pressed ? 0.72 : 1,
        },
      ]}
    >
      {icon && (
        <Icon name={icon} size={18} color={secondary ? c.green : c.bg} />
      )}
      <Txt bold style={{ color: secondary ? c.green : c.bg }}>
        {title}
      </Txt>
    </Pressable>
  );
}
export function IconButton({
  name,
  label,
  onPress,
}: {
  name: IconName;
  label: string;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 46,
        height: 46,
        borderRadius: 23,
        backgroundColor: c.card,
        borderColor: c.line,
        borderWidth: 1,
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.5 : 1,
      })}
    >
      <Icon name={name} />
    </Pressable>
  );
}
export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  const c = useColors();
  return (
    <View
      style={[
        {
          backgroundColor: c.card,
          borderWidth: 1,
          borderColor: c.line,
          borderRadius: 20,
          padding: 20,
          gap: 12,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Row({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return (
    <View
      style={[{ flexDirection: "row", alignItems: "center", gap: 12 }, style]}
    >
      {children}
    </View>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const c = useColors();
  return (
    <View style={{ gap: 7 }}>
      <Txt size={13} bold>
        {label}
      </Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.muted}
        {...props}
        style={[
          {
            color: c.ink,
            backgroundColor: c.bg,
            borderColor: c.line,
            borderWidth: 1,
            borderRadius: 12,
            padding: 13,
            fontSize: 16,
            minHeight: 48,
          },
          props.style,
        ]}
      />
    </View>
  );
}
export function Chips<T extends string>({
  values,
  value,
  onChange,
}: {
  values: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  const c = useColors();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {values.map((v) => (
        <Pressable
          key={v}
          accessibilityRole="button"
          accessibilityState={{ selected: v === value }}
          onPress={() => onChange(v)}
          style={{
            minHeight: 44,
            justifyContent: "center",
            paddingHorizontal: 14,
            borderRadius: 22,
            backgroundColor: v === value ? c.green : c.card,
            borderWidth: 1,
            borderColor: v === value ? c.green : c.line,
          }}
        >
          <Txt
            size={13}
            bold={v === value}
            style={{ color: v === value ? c.bg : c.muted }}
          >
            {v}
          </Txt>
        </Pressable>
      ))}
    </View>
  );
}
export function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: 48,
        gap: 12,
      }}
    >
      <Txt style={{ flex: 1 }}>{label}</Txt>
      <Icon
        name={value ? "checkbox" : "square-outline"}
        color={value ? c.green : c.muted}
        size={25}
      />
    </Pressable>
  );
}
export function Progress({ value }: { value: number }) {
  const c = useColors();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={{
        height: 7,
        backgroundColor: c.line,
        borderRadius: 4,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          height: 7,
          width: `${Math.max(0, Math.min(100, value * 100))}%`,
          backgroundColor: c.green,
          borderRadius: 4,
        }}
      />
    </View>
  );
}
export function Screen({
  children,
  title,
  subtitle,
  action,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  const c = useColors(),
    insets = useSafeAreaInsets(),
    { ready, error } = useStore();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 22,
          paddingBottom: Math.max(insets.bottom, 20) + 32,
          width: "100%",
          maxWidth: 940,
          alignSelf: "center",
          gap: 22,
        }}
      >
        <Row style={{ justifyContent: "space-between", paddingTop: 12 }}>
          <View style={{ flex: 1 }}>
            {subtitle && (
              <Txt
                size={12}
                bold
                muted
                style={{
                  letterSpacing: 1.8,
                  textTransform: "uppercase",
                  marginBottom: 7,
                }}
              >
                {subtitle}
              </Txt>
            )}
            <Txt size={32} bold style={{ letterSpacing: -1 }}>
              {title}
            </Txt>
          </View>
          {action}
        </Row>
        {error ? (
          <Card>
            <Txt>{error}</Txt>
          </Card>
        ) : !ready ? (
          <ActivityIndicator color={c.green} />
        ) : (
          children
        )}
      </ScrollView>
    </View>
  );
}
export function Sheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const c = useColors(),
    insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: "#071C2380",
        }}
      >
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: c.card,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            maxHeight: "92%",
            width: "100%",
            maxWidth: 620,
            alignSelf: "center",
            paddingBottom: insets.bottom + 16,
          }}
        >
          <Row
            style={{
              paddingHorizontal: 22,
              paddingVertical: 16,
              justifyContent: "space-between",
            }}
          >
            <Txt bold size={22} style={{ flex: 1 }}>
              {title}
            </Txt>
            <IconButton name="close" label="Close" onPress={onClose} />
          </Row>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 22, paddingTop: 0, gap: 16 }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
export function Empty({
  title,
  detail,
  icon = "leaf-outline",
}: {
  title: string;
  detail: string;
  icon?: IconName;
}) {
  return (
    <View style={{ paddingVertical: 35, alignItems: "center", gap: 10 }}>
      <Icon name={icon} size={42} />
      <Txt size={20} bold>
        {title}
      </Txt>
      <Txt muted style={{ textAlign: "center", maxWidth: 340 }}>
        {detail}
      </Txt>
    </View>
  );
}
export function ErrorText({ error }: { error: string }) {
  const c = useColors();
  return error ? (
    <Txt style={{ color: c.danger }}>
      <Text accessibilityRole="alert">{error}</Text>
    </Txt>
  ) : null;
}
export const styles = StyleSheet.create({
  stack: { gap: 16 },
  grow: { flex: 1 },
  section: { fontSize: 20, fontWeight: "600" },
});
