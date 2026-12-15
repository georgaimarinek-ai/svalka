export const reportReasons = [
  "prohibited",
  "fraud",
  "junk",
  "spam",
  "other",
] as const;
export type ReportReason = (typeof reportReasons)[number];

export const reasonLabels: Record<ReportReason, string> = {
  prohibited: "Запрещённый товар",
  fraud: "Мошенничество",
  junk: "Мусор, а не вещь",
  spam: "Спам или реклама",
  other: "Другое",
};

export const reasonHints: Record<ReportReason, string> = {
  prohibited: "Оружие, наркотики, алкоголь, лекарства, документы и подобное",
  fraud: "Просят предоплату, уводят на другие сайты, обманывают",
  junk: "Отходы, сломанное без шансов, опасное",
  spam: "Одно и то же много раз, реклама услуг или магазинов",
  other: "Опишите в комментарии",
};

export const MAX_REPORT_COMMENT = 1000;
/** Сколько жалоб один пользователь может отправить за сутки. */
export const REPORTS_PER_DAY = 10;
