import { HORROR_ASSETS } from '../data/assets';

interface DossierVisualProps {
  kind: 'spot-anomaly' | 'mirror-test' | 'deleted-thread';
}

const VISUAL_MAP = {
  'spot-anomaly': {
    src: HORROR_ASSETS.paleEyesCrack,
    alt: '半開きの襖の隙間から暗闇の奥でこちらを覗く視線',
    caption: '昭和五十四年 · 和室記録',
  },
  'mirror-test': {
    src: HORROR_ASSETS.antiqueMirror,
    alt: '深夜の薄暗い廊下に置かれた古びた姿見と奥に映る人影',
    caption: '保管番号 〇八 · 古鏡記録',
  },
} as const;

export function DossierVisual({ kind }: DossierVisualProps) {
  if (kind === 'deleted-thread') {
    return (
      <div className="ui-win98 relative flex aspect-[16/10] w-full min-w-0 flex-col justify-between overflow-hidden border border-white/10 bg-[#090A0D] p-3.5 transition-colors duration-200 group-hover:border-white/25">
        <div
          aria-hidden="true"
          className="horror-scanlines pointer-events-none absolute inset-0 opacity-45"
        />
        <div className="relative z-10 flex items-center justify-between gap-2 border-b border-white/10 pb-1.5 text-[11px] text-[#8E887F] tabular-nums">
          <span className="truncate">occult.2ch.net/1092847331/</span>
          <span className="shrink-0 text-[#FCA5A5]">閲覧 2</span>
        </div>
        <div className="relative z-10 space-y-1.5 py-1 text-[11px] leading-relaxed">
          <p className="truncate text-[#86EFAC] tabular-nums">
            1 ：名無しの閲覧者 04/08/19 01:42
          </p>
          <p className="line-clamp-2 text-[#D6D0C6]">
            押し入れの古いフロッピーを開いたら、白い画面に女の後ろ姿だけ置いてあった。
          </p>
          <p className="truncate text-[#FCA5A5] tabular-nums">
            4 ：&gt;&gt;1 ×が効かない。後ろでイスがきしんだ
          </p>
        </div>
        <span
          aria-hidden="true"
          className="pointer-events-none relative z-10 text-[11px] text-[#8E887F] tabular-nums"
        >
          平成十六年 · 削除済記録
        </span>
      </div>
    );
  }

  const item = VISUAL_MAP[kind];

  return (
    <div className="relative aspect-[16/10] w-full min-w-0 overflow-hidden border border-white/10 bg-[#08080A] transition-colors duration-200 group-hover:border-white/25">
      <img
        src={item.src}
        alt={item.alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
      />
      <div
        aria-hidden="true"
        className="horror-scanlines pointer-events-none absolute inset-0 opacity-35"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/90 via-transparent to-black/15"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 left-3 text-xs text-[#D6D0C6] tabular-nums"
      >
        {item.caption}
      </span>
    </div>
  );
}
