import { router, usePathname, type Href } from 'expo-router'
import { useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useUi, withInterfaceFont } from './ui'

type MenuItem = { label: string; href?: Href; path?: string }
const primary: MenuItem[] = [
  { label: 'Trang chủ', href: '/', path: '/' }, { label: 'Lộ trình', href: '/learn', path: '/learn' },
  { label: 'Tra từ điển', href: '/dictionary', path: '/dictionary' },
]
const vocab: MenuItem[] = [
  { label: 'Bảng chữ cái', href: '/alphabet', path: '/alphabet' }, { label: 'Từ vựng', href: '/vocab', path: '/vocab' }, { label: 'Sổ tay từ vựng' },
]
const grammar: MenuItem[] = [{ label: 'Ngữ pháp', href: '/grammar', path: '/grammar' }, { label: 'Sổ tay ngữ pháp' }]
const more: MenuItem[] = [
  { label: 'Ôn tập', href: '/review', path: '/review' }, { label: 'Luyện đề' }, { label: 'AI học tập' }, { label: 'Bảng xếp hạng' },
  { label: 'Giới thiệu bạn bè' }, { label: 'Cộng đồng' }, { label: 'Cài đặt học tập', href: '/settings', path: '/settings' }, { label: 'Tài khoản', href: '/account', path: '/account' },
]
export function NavigationMenu() {
  const { colors } = useUi()
  const menu = makemenu(colors)

  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState({ vocab: true, grammar: true })
  const path = usePathname()
  const insets = useSafeAreaInsets()
  function item(entry: MenuItem) {
    const active = entry.path === path
    return <Pressable key={entry.label} accessibilityRole="button" accessibilityState={{ disabled: !entry.href, selected: active }} disabled={!entry.href} onPress={() => { if (entry.href) { setOpen(false); router.push(entry.href) } }} style={[menu.row, active && menu.active]}><Text style={[menu.label, !entry.href && menu.muted]}>{entry.label}</Text>{!entry.href && <Text style={menu.soon}>Sắp ra mắt</Text>}</Pressable>
  }
  function group(key: 'vocab' | 'grammar', title: string, children: MenuItem[]) {
    return <View><Pressable accessibilityRole="button" accessibilityState={{ expanded: expanded[key] }} onPress={() => setExpanded((current) => ({ ...current, [key]: !current[key] }))} style={menu.row}><Text style={menu.group}>{title}</Text><Text style={menu.group}>{expanded[key] ? '⌃' : '⌄'}</Text></Pressable>{expanded[key] && <View style={menu.children}>{children.map(item)}</View>}</View>
  }
  return <><Pressable accessibilityRole="button" accessibilityLabel="Mở menu điều hướng" onPress={() => setOpen(true)} style={menu.trigger}><Text style={menu.group}>☰</Text></Pressable><Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}><View style={[menu.container, { paddingTop: insets.top }]}><View style={menu.header}><Text accessibilityRole="header" style={menu.title}>Haru · Menu</Text><Pressable accessibilityRole="button" accessibilityLabel="Đóng menu" onPress={() => setOpen(false)} style={menu.trigger}><Text style={menu.label}>Đóng</Text></Pressable></View><ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 20) }}><Text style={menu.heading}>HỌC TẬP</Text>{primary.map(item)}{group('vocab', 'Từ vựng', vocab)}{group('grammar', 'Ngữ pháp', grammar)}{more.map(item)}</ScrollView></View></Modal></>
}
const makemenu = (colors: ReturnType<typeof useUi>['colors']) => withInterfaceFont(StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 }, title: { color: colors.ink, fontSize: 22, fontWeight: '800' }, heading: { color: colors.muted, fontWeight: '700', fontSize: 12, marginVertical: 12 },
  trigger: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8 }, row: { minHeight: 48, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 10 }, active: { backgroundColor: colors.soft }, label: { color: colors.ink, fontSize: 16, fontWeight: '600' }, group: { color: colors.ink, fontSize: 16, fontWeight: '800' }, muted: { color: colors.muted }, soon: { color: colors.muted, fontSize: 11 }, children: { borderLeftWidth: 2, borderColor: colors.line, marginLeft: 14, paddingLeft: 10 },
}), colors.fontFamily)
