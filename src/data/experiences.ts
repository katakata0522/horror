import { HORROR_ASSETS } from './assets';
import type { HorrorExperience } from '../types/horror';

export const HORROR_EXPERIENCES: readonly HorrorExperience[] = [
  {
    id: 'dont-search',
    title: '赤い傘を探さないで',
    subtitle: '撮影日時不明の交差点写真',
    scareLevel: 5,
    summary:
      '雨上がりの交差点で、写っている全員が同じ方向を向いて立っている。後ろ姿ばかりの中に、一本だけ赤い傘が混じっている。',
    imageSrc: HORROR_ASSETS.crowdRoom,
    imageAlt: '雨上がりの交差点に立ち尽くす群衆と一本の赤い傘',
  },
  {
    id: 'midnight-call',
    title: '深夜二時の非通知着信',
    subtitle: '公衆回線経由の着信記録',
    scareLevel: 5,
    summary:
      '午前二時すぎ、非通知で鳴り続ける電話。切ってもすぐにかかってくる。受話口の向こうの雨音は、なぜか今の外と同じ強さで降っている。',
    imageSrc: HORROR_ASSETS.womanShadow,
    imageAlt: '暗い戸口の奥に佇む長い黒髪の女性のシルエット',
  },
  {
    id: 'red-room',
    title: '赤い部屋',
    subtitle: '消去不能な確認窓の記録',
    scareLevel: 4,
    summary:
      '「あなたは　　　好きですか？」古い確認窓がひとつだけ開く。×を押すたび、抜けていた文字が少しずつ埋まっていく。',
    imageSrc: HORROR_ASSETS.redDoorway,
    imageAlt: '深紅に染まった部屋と中央でわずかに開いた暗い木扉',
  },
  {
    id: 'cctv-404',
    title: '四〇四号室の監視映像',
    subtitle: '夜間巡回モニター記録',
    scareLevel: 4,
    summary:
      '夜間警備室に残された四台のモニター映像。七年前から空室の四〇四号室の前だけ、午前二時になると映像が乱れる。',
    imageSrc: HORROR_ASSETS.cctvHall,
    imageAlt: '深夜のマンションのエレベーターホールを映す暗視監視カメラ映像',
  },
  {
    id: 'cursed-train',
    title: '終電・黒淵口駅',
    subtitle: '路線図に存在しない無人駅の記録',
    scareLevel: 5,
    summary:
      '終電で眠り込み、目を覚ましたら聞いたことのない無人駅に停まっていた。ホームの向こうは深い霧で、駅名標の文字だけがうっすら濡れて光っている。',
    imageSrc: HORROR_ASSETS.midnightStation,
    imageAlt: '深い霧に包まれた深夜の無人駅ホームと闇へ消える線路',
  },
  {
    id: 'cursed-radio',
    title: '深夜の禁じられた周波数',
    subtitle: '未確認短波の傍受記録',
    scareLevel: 4,
    summary:
      '電源を抜いたはずの古いラジオから、夜中だけ砂嵐が聞こえる。ダイヤルをゆっくり回すと、ノイズの奥で誰かが同じ数字を繰り返している。',
    imageSrc: HORROR_ASSETS.radioDesk,
    imageAlt: '暗い机の上で鈍い橙色に光る古いアナログラジオ受信機',
  },
  {
    id: 'spot-anomaly',
    title: '開かずの襖・間違い探し',
    subtitle: '二枚の和室写真の観察記録',
    scareLevel: 5,
    summary:
      '同じ和室を続けて撮ったはずの二枚の写真。並べて見ると、暗い襖のあたりにいくつも食い違いがある。',
  },
  {
    id: 'mirror-test',
    title: '鏡の間の心理診断',
    subtitle: '古鏡を前に行う五つの問い',
    scareLevel: 4,
    summary:
      '五つの短い問いに答えていく古い診断書。選んだ答えはすべて記録され、最後に姿見の前へ通される。',
  },
  {
    id: 'deleted-thread',
    title: '旧掲示板・消されたスレ',
    subtitle: '平成十六年に削除された記録の残滓',
    scareLevel: 4,
    summary:
      '平成十六年八月十九日、深夜二時に途中で消えたスレッドの控え。誰が復元したのかは分からず、最後の二件だけ投稿日時がおかしい。',
  },
];
