// The replay link, frame capture tool and regression checks share this list.
export const highlights=[
 {game:22,start:84,turn:85,raid:88,unit:49,image:'tower.jpg',
  title:'一台机甲，连拆三座基地',note:'陈默先丢一座基地，49 号从第 88 回合开始反击'},
 {game:23,start:61,turn:63,raid:72,unit:24,zoom:4.5,image:'counter.jpg',
  title:'换边后，北华怎么打？',note:'同一张图，北华 24 号离第一座基地只差 11 回合'},
 {game:186,start:520,turn:531,raid:532,unit:30,image:'opening.jpg',
  title:'12 台机甲，能赢 19 台吗？',note:'第 531 回合，陈默兵力落后，双方仍是 3 比 3'}
]
export const filmPath=h=>'film/'+h.game+'/'+h.start+'/3d/raid-'+h.raid
