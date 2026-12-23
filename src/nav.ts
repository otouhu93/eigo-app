// 画面は URL の # で切り替える。スマホの「戻る」で前の画面に戻れるようにするため

export const viewNow = () => location.hash.slice(1);

export function goBack() {
  if (history.length > 1) history.back();
  else location.replace('#');
}
