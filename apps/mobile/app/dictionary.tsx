import { Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { Screen, useUi, withInterfaceFont } from '../src/ui'
import { useDictionary } from '../src/use-dictionary'
import { findAudio, textbookUnits } from '../src/catalog'
import { Pronunciation } from '../src/pronunciation'
import type { DictionaryEntry } from '@haru/learning'
const pos:Record<string,string>={'명사':'Danh từ','대명사':'Đại từ','동사':'Động từ','형용사':'Tính từ','부사':'Trạng từ','조사':'Tiểu từ','어미':'Đuôi câu','품사 없음':'Cụm từ'}
const levels:Record<string,string>={'초급':'Sơ cấp','중급':'Trung cấp','고급':'Cao cấp'}
const source='https://krdict.korean.go.kr/vie/mainAction'
function Entry({entry}:{entry:DictionaryEntry}) {
  const {colors,styles}=useUi(), local=makeStyles(colors)
  const known=textbookUnits.flatMap(unit=>unit.vocab).find(item=>item.korean===entry.word)
  const audio=known?.audio&&findAudio(known.audio.src,known.audio.creditId)
  return <View style={local.card}>
    <Text accessibilityRole="header" style={local.word}>{entry.word}</Text>
    {!!entry.pronunciation && <Text style={styles.body}>[{entry.pronunciation}]</Text>}
    <View style={local.row}>{[entry.origin,pos[entry.partOfSpeech]??entry.partOfSpeech,levels[entry.level]??entry.level].filter(Boolean).map((label,index)=><Text key={index} style={local.tag}>{label}</Text>)}</View>
    {audio && <><Pronunciation {...audio} glyph={entry.word}/><Text style={styles.body}>Bản ghi trong giáo trình Haru</Text></>}
    {entry.senses.map((sense,index)=><View key={`${sense.order}-${index}`} style={local.sense}>
      <Text style={local.number}>{sense.order}</Text><View style={{flex:1}}>
        <Text style={local.meaning}>{sense.meaningVi||'Chưa có bản dịch tiếng Việt'}</Text>
        {!!sense.definitionKo && <Text style={styles.body}>{sense.definitionKo}</Text>}
        {!!sense.definitionVi && <Text style={styles.body}>{sense.definitionVi}</Text>}
      </View>
    </View>)}
    <Pressable accessibilityRole="link" style={local.source} onPress={()=>void Linking.openURL(entry.sourceUrl)}><Text style={local.link}>Xem từ điển gốc ↗</Text></Pressable>
  </View>
}
export default function DictionaryScreen() {
  const {colors,styles}=useUi(),local=makeStyles(colors)
  const {query,edit,search,data,recent,loading,error}=useDictionary()
  return <Screen compact>
    <Text accessibilityRole="header" style={styles.title}>Tra từ điển</Text>
    <Text style={styles.body}>Tra nghĩa tiếng Việt của từ tiếng Hàn: phát âm, từ loại, từ gốc và cấp độ từ vựng.</Text>
    <View style={local.row}><TextInput accessibilityLabel="Từ tiếng Hàn" style={local.input} value={query} onChangeText={edit} maxLength={80} placeholder="Nhập từ tiếng Hàn… (vd: 시간)" placeholderTextColor={colors.muted} autoCapitalize="none" autoCorrect={false} returnKeyType="search" onSubmitEditing={()=>void search()}/>
      {!!query && <Pressable accessibilityRole="button" accessibilityLabel="Xóa từ tìm kiếm" style={local.source} onPress={()=>edit('')}><Text style={local.link}>Xóa</Text></Pressable>}
    </View>
    <Pressable accessibilityRole="button" accessibilityState={{disabled:!query.trim()||loading}} disabled={!query.trim()||loading} style={[styles.button,(!query.trim()||loading)&&{opacity:.5}]} onPress={()=>void search()}><Text style={styles.buttonText}>{loading?'Đang tra…':'Tra từ'}</Text></Pressable>
    <Text style={styles.body}>Tìm theo từ tiếng Hàn. Hiện bản dịch tiếng Việt khi nguồn có cung cấp.</Text>
    {!data && !loading && recent.length>0 && <View style={local.row}><Text style={styles.body}>Tra gần đây:</Text>{recent.map(word=><Pressable key={word} accessibilityRole="button" style={local.recent} disabled={loading} onPress={()=>void search(word)}><Text style={local.link}>{word}</Text></Pressable>)}</View>}
    {loading && <Text accessibilityLiveRegion="polite" style={styles.body}>Đang tìm trong từ điển Hàn–Việt…</Text>}
    {!!error && <View style={styles.statusPanel}><Text accessibilityRole="alert" style={styles.body}>{error}</Text><Pressable accessibilityRole="link" style={local.source} onPress={()=>void Linking.openURL(source)}><Text style={local.link}>Mở từ điển nguồn ↗</Text></Pressable></View>}
    {data && <><View style={local.row}><Text style={local.tag}>Hàn → Việt</Text><Text accessibilityLiveRegion="polite" style={styles.body}>{data.total} kết quả cho “{data.query}”</Text></View>
      {data.entries.length?data.entries.map(entry=><Entry key={entry.id} entry={entry}/>):<Text style={styles.body}>Không tìm thấy từ phù hợp. Hãy thử từ gốc hoặc kiểm tra chính tả.</Text>}
      {data.total>10 && <View style={local.row}><Pressable accessibilityRole="button" disabled={data.page<=1} accessibilityState={{disabled:data.page<=1}} style={local.recent} onPress={()=>void search(data.query,data.page-1)}><Text style={local.link}>← Trước</Text></Pressable><Text style={styles.body}>Trang {data.page}</Text><Pressable accessibilityRole="button" disabled={data.page*10>=data.total||data.page>=100} accessibilityState={{disabled:data.page*10>=data.total||data.page>=100}} style={local.recent} onPress={()=>void search(data.query,data.page+1)}><Text style={local.link}>Sau →</Text></Pressable></View>}
    </>}
    <Pressable accessibilityRole="link" style={local.source} onPress={()=>void Linking.openURL(source)}><Text style={styles.body}>Dữ liệu: Từ điển tiếng Hàn cơ bản — Viện Quốc ngữ Hàn Quốc ↗</Text></Pressable>
  </Screen>
}
const makeStyles=(colors:ReturnType<typeof useUi>['colors'])=>withInterfaceFont(StyleSheet.create({
  row:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:8,marginVertical:4},
  input:{flex:1,minWidth:180,borderWidth:2,borderColor:colors.ink,borderRadius:5,padding:12,backgroundColor:colors.surface,color:colors.ink,fontSize:17,minHeight:50},
  card:{borderWidth:2,borderColor:colors.ink,borderRadius:5,padding:14,backgroundColor:colors.surface,marginTop:8},
  word:{color:colors.ink,fontSize:30,fontWeight:'700'},meaning:{color:colors.ink,fontSize:18,fontWeight:'700'},
  sense:{flexDirection:'row',gap:10,marginTop:12},number:{color:'#fff',backgroundColor:colors.brand,borderRadius:5,padding:5,alignSelf:'flex-start',fontWeight:'700'},
  tag:{backgroundColor:colors.soft,color:colors.brandDark,padding:6,borderWidth:1,borderColor:colors.ink,borderRadius:4},
  recent:{backgroundColor:colors.surface,borderColor:colors.ink,borderWidth:1,borderRadius:5,padding:10,minHeight:44},
  source:{minHeight:44,justifyContent:'center',paddingVertical:10},link:{color:colors.brandDark,fontWeight:'700'},
}),colors.fontFamily)
