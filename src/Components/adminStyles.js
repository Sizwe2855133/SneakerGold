import { useEffect } from "react";

const FONT_LINKS = [
  "https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Mono:wght@400;500&family=Outfit:wght@300;400;500;600&display=swap",
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css",
];

export function useAdminFonts() {
  useEffect(() => {
    const added = FONT_LINKS.map((href) => {
      if (document.querySelector(`link[href="${href}"]`)) return null;
      const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href;
      document.head.appendChild(l); return l;
    });
    return () => added.forEach((l) => l && l.remove());
  }, []);
}

export const styles = `
.adm { --ink:#0C0C0C; --cream:#F7F4EF; --volt:#D4FF00; --ember:#FF4500; --muted:#6B6760; --card:#161614; --line:#2A2A28; --ok:#5BD98A;
  background: var(--ink); color: var(--cream); font-family: 'Outfit', sans-serif; min-height: 100vh; line-height: 1.5; }
.adm *, .adm *::before, .adm *::after { box-sizing: border-box; }
.adm button, .adm input, .adm select { font-family: inherit; }
.adm .disp { font-family: 'Bebas Neue', sans-serif; letter-spacing: 0.04em; }
.adm .mono { font-family: 'DM Mono', monospace; }
.adm-bar { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 16px 5%; border-bottom: 1px solid rgba(212,255,0,0.15); background: rgba(12,12,12,0.96); position: sticky; top: 0; z-index: 50; }
.adm-logo { font-size: 28px; line-height: 1; } .adm-logo em { color: var(--volt); font-style: normal; }
.adm-logo small { font-family: 'DM Mono', monospace; font-size: 10px; letter-spacing: 0.15em; color: var(--muted); margin-left: 12px; text-transform: uppercase; }
.adm-link { background: none; border: 1px solid var(--line); color: var(--cream); padding: 8px 14px; border-radius: 4px; font-family: 'DM Mono', monospace; font-size: 11px; letter-spacing: 0.06em; cursor: pointer; text-decoration: none; transition: border-color .2s, color .2s; }
.adm-link:hover { border-color: var(--volt); color: var(--volt); }
.adm-wrap { padding: 32px 5% 80px; max-width: 1280px; margin: 0 auto; }
.adm-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 28px; }
.adm-stat { background: var(--card); border: 1px solid #1E1E1C; border-radius: 8px; padding: 18px 20px; }
.adm-stat b { display: block; font-family: 'Bebas Neue', sans-serif; font-size: 40px; line-height: 1; color: var(--volt); font-weight: 400; }
.adm-stat span { font-family: 'DM Mono', monospace; font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }
.adm-tabs { display: flex; gap: 4px; border-bottom: 1px solid #1E1E1C; margin-bottom: 28px; overflow-x: auto; }
.adm-tab { background: none; border: none; color: var(--muted); padding: 12px 18px; font-family: 'DM Mono', monospace; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; cursor: pointer; border-bottom: 2px solid transparent; white-space: nowrap; }
.adm-tab:hover { color: var(--cream); } .adm-tab.on { color: var(--volt); border-color: var(--volt); }
.adm-h { font-size: 40px; line-height: 1; margin-bottom: 20px; }
.adm-toolbar { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
.adm-in, .adm-sel { background: var(--card); border: 1px solid var(--line); border-radius: 6px; color: var(--cream); padding: 11px 14px; font-size: 14px; outline: none; width: 100%; transition: border-color .2s; }
.adm-in:focus, .adm-sel:focus { border-color: var(--volt); }
.adm-in.bad, .adm-sel.bad { border-color: var(--ember); }
.adm-toolbar .adm-in { flex: 1; min-width: 200px; } .adm-toolbar .adm-sel { width: 200px; }
.adm-btn { background: var(--volt); color: var(--ink); border: none; border-radius: 6px; padding: 12px 24px; font-family: 'Bebas Neue', sans-serif; font-size: 18px; letter-spacing: 0.06em; cursor: pointer; transition: background .2s, transform .15s; }
.adm-btn:hover:not(:disabled) { background: #EEFF00; } .adm-btn:active:not(:disabled) { transform: scale(0.98); }
.adm-btn:disabled { opacity: .5; cursor: not-allowed; }
.adm-btn.ghost { background: transparent; color: var(--cream); border: 1px solid var(--line); } .adm-btn.ghost:hover:not(:disabled) { background: transparent; border-color: var(--volt); color: var(--volt); }
.adm-table-wrap { overflow-x: auto; border: 1px solid #1E1E1C; border-radius: 8px; background: var(--card); }
.adm-table { width: 100%; border-collapse: collapse; min-width: 680px; }
.adm-table th { text-align: left; font-family: 'DM Mono', monospace; font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); padding: 14px 16px; border-bottom: 1px solid #1E1E1C; font-weight: 400; }
.adm-table td { padding: 12px 16px; border-bottom: 1px solid #1E1E1C; font-size: 14px; vertical-align: middle; }
.adm-table tr:last-child td { border-bottom: none; }
.adm-thumb { width: 48px; height: 60px; object-fit: cover; border-radius: 4px; background: #111; display: block; }
.adm-thumb.logo { width: 60px; height: 60px; object-fit: contain; background: var(--cream); padding: 6px; }
.adm-pill { display: inline-block; font-family: 'DM Mono', monospace; font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; background: var(--volt); color: var(--ink); padding: 3px 8px; border-radius: 3px; }
.adm-act { display: flex; gap: 8px; justify-content: flex-end; }
.adm-sm { background: none; border: 1px solid var(--line); color: var(--cream); border-radius: 4px; padding: 6px 12px; font-family: 'DM Mono', monospace; font-size: 11px; cursor: pointer; transition: border-color .2s, color .2s; }
.adm-sm:hover { border-color: var(--volt); color: var(--volt); } .adm-sm.danger:hover, .adm-sm.danger.arm { border-color: var(--ember); color: var(--ember); }
.adm-empty { text-align: center; padding: 56px 16px; color: var(--muted); font-family: 'DM Mono', monospace; font-size: 13px; }
.adm-grid { display: grid; grid-template-columns: 1fr 320px; gap: 32px; align-items: start; }
.adm-form { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
.adm-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; } .adm-field.full { grid-column: 1 / -1; }
.adm-field label { font-family: 'DM Mono', monospace; font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--muted); }
.adm-err { color: var(--ember); font-size: 12px; }
.adm-hint { color: var(--muted); font-size: 12px; }
.adm-drop { border: 1.5px dashed var(--line); border-radius: 8px; padding: 28px 16px; text-align: center; cursor: pointer; transition: border-color .2s, background .2s; color: var(--muted); font-size: 14px; }
.adm-drop:hover, .adm-drop.over { border-color: var(--volt); background: rgba(212,255,0,0.04); color: var(--cream); }
.adm-drop i { font-size: 28px; display: block; margin-bottom: 8px; color: var(--volt); }
.adm-drop.bad { border-color: var(--ember); }
.adm-thumbs { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 4px; }
.adm-thumbwrap { position: relative; width: 84px; }
.adm-thumbwrap img { width: 84px; height: 105px; object-fit: cover; border-radius: 6px; display: block; background: #111; }
.adm-thumbwrap .x { position: absolute; top: 4px; right: 4px; width: 22px; height: 22px; border-radius: 50%; border: none; background: rgba(0,0,0,.75); color: #fff; cursor: pointer; line-height: 1; }
.adm-thumbwrap .cover { display: block; width: 100%; margin-top: 4px; background: none; border: none; color: var(--muted); font-family: 'DM Mono', monospace; font-size: 10px; cursor: pointer; }
.adm-thumbwrap .cover:hover { color: var(--volt); }
.adm-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.adm-chip { background: none; border: 1px solid var(--line); color: var(--cream); border-radius: 4px; padding: 6px 12px; font-family: 'DM Mono', monospace; font-size: 11px; cursor: pointer; }
.adm-chip:hover { border-color: var(--volt); }
.adm-chip.on { background: var(--volt); border-color: var(--volt); color: var(--ink); }
.adm-preview { position: sticky; top: 90px; } .adm-preview > p { margin-bottom: 10px; }
.adm-pcard { background: var(--card); border: 1px solid #1E1E1C; border-radius: 8px; overflow: hidden; }
.adm-pcard .im { height: 300px; position: relative; background: #111; } .adm-pcard .im img { width: 100%; height: 100%; object-fit: cover; display: block; }
.adm-pcard .im.logo { background: var(--cream); height: 220px; } .adm-pcard .im.logo img { object-fit: contain; padding: 28px; }
.adm-pcard .bd { padding: 16px; } .adm-pcard .ct { font-family: 'DM Mono', monospace; font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); margin-bottom: 6px; }
.adm-pcard .nm { font-size: 14px; font-weight: 500; margin-bottom: 10px; }
.adm-pcard .pr { font-family: 'Bebas Neue', sans-serif; font-size: 22px; color: var(--volt); }
.adm-notice { position: fixed; bottom: 28px; right: 28px; padding: 14px 22px; border-radius: 6px; font-family: 'DM Mono', monospace; font-size: 12px; z-index: 100; box-shadow: 0 8px 30px rgba(0,0,0,.4); background: var(--volt); color: var(--ink); max-width: 90vw; }
.adm-notice.err { background: var(--ember); color: #fff; }
.adm-login { max-width: 400px; margin: 0 auto; padding: 12vh 5% 0; } .adm-login .adm-field { margin-bottom: 16px; }
.adm-center { display: flex; align-items: center; justify-content: center; min-height: 100vh; color: var(--muted); font-family: 'DM Mono', monospace; }
.adm code { background: #1E1E1C; padding: 1px 6px; border-radius: 3px; font-family: 'DM Mono', monospace; font-size: 12px; color: var(--volt); }
.adm-ok { color: var(--ok); } .adm-bad { color: var(--ember); }
@media (max-width: 900px) { .adm-grid { grid-template-columns: 1fr; } .adm-preview { position: static; order: -1; max-width: 320px; } }
@media (max-width: 600px) { .adm-form, .adm-stats { grid-template-columns: 1fr; } .adm-bar { padding: 12px 4%; } .adm-logo small { display: none; } }
`;
