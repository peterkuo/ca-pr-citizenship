'use strict';

const messages = {
  "en": {
    "name": "English (CA)",
    "appTitle": "Canada PR & Citizenship Days",
    "scopeLine": "Canada (IRCC) · 100% on-device · Travel history never leaves your device",
    "pastTitle": "Version history",
    "pastCurrent": "Current version",
    "pastHint": "Open a fixed version in a new tab with separate settings, or download its HTML file. Your current app stays unchanged.",
    "openPast": "Open",
    "savePast": "Download",
    "pastAll": "Show all versions",
    "pastLoading": "Loading…",
    "pastEmpty": "No earlier versions available.",
    "pastUnavailable": "Connect to the internet and reopen version history to retry.",
    "language": "Language",
    "auto": "Automatic",
    "help": "Help",
    "close": "Close",
    "installApple": "In Safari, tap Share → Add to Home Screen → Add.",
    "installAndroid": "In Chrome, open the ⋮ menu and choose Install or Add to Home screen. Follow the prompts.",
    "download": "Download offline HTML",
    "browserUpdates": "Your browser checks for updates when you open this page.",
    "updates": "To update this installed app, select “Check for updates and install”. The new version takes effect next time you open it.",
    "downloadHelp": "Save the current version as an offline HTML file. This does not update the installed app. Download again for a newer version.",
    "fixedVersion": "The HTML file never updates itself, even online. Download it again for a newer version.",
    "author": "TaiOne sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.",
    "feedback": "Report issue / suggestion / wish",
    "clear": "Clear",
    "checkUpdate": "Check for updates and install",
    "checking": "Checking…",
    "latest": "Already up to date.",
    "updated": "Update saved. It will apply next time you open the app.",
    "updateFailed": "Update failed. Try again when online.",
    "prHeading": "PR Residency Obligation",
    "prTarget": "/ 730 d",
    "citHeading": "Citizenship Physical Presence",
    "citTarget": "/ 1,095 d",
    "statusNeedsPr": "Set PR date",
    "statusNotPrYet": "Future PR date",
    "statusBeforeRuleWindow": "Before 2017-10-11",
    "statusMet": "Met (730+)",
    "statusOnTrack": "On track",
    "statusAtRisk": "Tight buffer",
    "statusBelow": "Below 730",
    "statusEligible": "Eligible (1,095+)",
    "statusInProgress": "In progress",
    "disclaimer": "For local estimation only — not legal or immigration advice. Based on IRPA s. 28 (730-day PR obligation) and Citizenship Act s. 5(1)(c) (1,095-day physical presence).",
    "datesHeading": "Key dates",
    "prDateLabel": "PR landing date",
    "prePrDateLabel": "Pre-PR status start (optional)",
    "prePrHint": "Temporary resident / protected person start in Canada (0.5× credit, max 365 d)",
    "asOfDateLabel": "As-of date",
    "todayBtn": "Today",
    "tripsHeading": "Trips outside Canada",
    "loadSample": "Load example",
    "exportCsv": "Export CSV",
    "clearAll": "Clear all",
    "departLabel": "Departed Canada",
    "returnLabel": "Returned to Canada",
    "ongoingLabel": "Still abroad",
    "noteLabel": "Note (optional)",
    "notePlaceholder": "e.g. Seattle weekend, family visit",
    "addTrip": "Add trip",
    "ruleHint": "IRCC rule: both departure and return days count as days in Canada. Overlapping trips are merged automatically.",
    "emptyTrips": "No trips recorded — assuming continuous physical presence in Canada since your start date.",
    "removeTrip": "Remove",
    "undo": "Undo",
    "shareTool": "Share this tool",
    "backupJson": "Backup JSON",
    "restoreJson": "Restore JSON",
    "guideTitle": "How IRCC rules are applied",
    "guidePr": "PR Residency Obligation (730 days): Under IRPA s. 28, permanent residents need at least 730 days in Canada in any rolling 5-year window. If you have been a PR for under 5 years, you remain compliant as long as you can still reach 730 days before your 5th PR anniversary.",
    "guideCit": "Citizenship Physical Presence (1,095 days): Under Citizenship Act s. 5(1)(c) (effective Oct 11, 2017), applicants need 1,095 days within the 5 years immediately before the signing date. Valid pre-PR days in Canada count at 0.5× up to 365 days max.",
    "guideTravel": "Departure & return days: Both the day you leave Canada and the day you return count as days in Canada (0 full days absent for same-day or 1-night trips). Overlapping trips are merged automatically so no absent day is double-counted.",
    "guidePrivacy": "Privacy & disclaimer: All dates and trips stay strictly in this browser. For local estimation only — verify official counts with IRCC before applying.",
    "lawReviewWarning": "Statutory rules were scheduled for periodic review on {date} ({authority}). Calculations remain available — please verify current IRCC rules before applying."
  },
  "fr": {
    "name": "Français (CA)",
    "appTitle": "Jours RP et citoyenneté (CA)",
    "scopeLine": "Canada (IRCC) · 100 % sur l’appareil · Vos voyages restent privés",
    "pastTitle": "Historique des versions",
    "pastCurrent": "Version actuelle",
    "pastHint": "Ouvrez une version figée dans un nouvel onglet avec des réglages séparés ou téléchargez son fichier HTML. Votre application actuelle reste inchangée.",
    "openPast": "Ouvrir",
    "savePast": "Télécharger",
    "pastAll": "Afficher toutes les versions",
    "pastLoading": "Chargement…",
    "pastEmpty": "Aucune version antérieure disponible.",
    "pastUnavailable": "Connectez-vous à Internet et rouvrez l’historique pour réessayer.",
    "language": "Langue",
    "auto": "Automatique",
    "help": "Aide",
    "close": "Fermer",
    "installApple": "Dans Safari, touchez Partager → Sur l’écran d’accueil → Ajouter.",
    "installAndroid": "Dans Chrome, ouvrez le menu ⋮ et choisissez Installer ou Ajouter à l’écran d’accueil, puis suivez les instructions.",
    "download": "Télécharger le HTML hors ligne",
    "browserUpdates": "Votre navigateur vérifie les mises à jour à l’ouverture de cette page.",
    "updates": "Pour mettre à jour l’application installée, sélectionnez « Vérifier les mises à jour et installer ». La nouvelle version s’appliquera au prochain lancement.",
    "downloadHelp": "Enregistre la version actuelle en fichier HTML hors ligne. Cela ne met pas à jour l’application installée.",
    "fixedVersion": "Ce fichier HTML ne se met jamais à jour tout seul, même en ligne. Téléchargez-le de nouveau pour obtenir une version plus récente.",
    "author": "TaiOne évoque Taïwan. Si ces petits outils vous simplifient la journée, j’espère qu’ils vous feront un peu plus aimer Taïwan.",
    "feedback": "Signaler un bug / suggestion / souhait",
    "clear": "Effacer",
    "checkUpdate": "Vérifier les mises à jour et installer",
    "checking": "Vérification…",
    "latest": "Déjà à jour.",
    "updated": "Mise à jour enregistrée. Elle s’appliquera au prochain lancement.",
    "updateFailed": "Échec de la mise à jour. Réessayez en ligne.",
    "prHeading": "Obligation de résidence (RP)",
    "prTarget": "/ 730 j",
    "citHeading": "Présence effective (Citoyenneté)",
    "citTarget": "/ 1 095 j",
    "statusNeedsPr": "Indiquer la date RP",
    "statusNotPrYet": "Date RP future",
    "statusBeforeRuleWindow": "Avant le 2017-10-11",
    "statusMet": "Atteint (730+)",
    "statusOnTrack": "En bonne voie",
    "statusAtRisk": "Marge réduite",
    "statusBelow": "Sous 730 j",
    "statusEligible": "Admissible (1 095+)",
    "statusInProgress": "En cours",
    "disclaimer": "Estimation locale uniquement — ne constitue pas un avis juridique ou en immigration. Fondé sur la LIPR art. 28 (730 jours RP) et la Loi sur la citoyenneté art. 5(1)c) (1 095 jours).",
    "datesHeading": "Dates clés",
    "prDateLabel": "Date d’établissement (RP)",
    "prePrDateLabel": "Début statut pré-RP (optionnel)",
    "prePrHint": "Résident temporaire / personne protégée au Canada (crédit 0,5×, max 365 j)",
    "asOfDateLabel": "Date de référence",
    "todayBtn": "Aujourd’hui",
    "tripsHeading": "Séjours hors du Canada",
    "loadSample": "Charger un exemple",
    "exportCsv": "Exporter CSV",
    "clearAll": "Tout effacer",
    "departLabel": "Départ du Canada",
    "returnLabel": "Retour au Canada",
    "ongoingLabel": "Toujours à l’étranger",
    "noteLabel": "Note (optionnelle)",
    "notePlaceholder": "ex. week-end à Seattle, famille",
    "addTrip": "Ajouter un séjour",
    "ruleHint": "Règle d’IRCC : les jours de départ et de retour comptent comme des jours au Canada. Les séjours qui se chevauchent sont fusionnés automatiquement.",
    "emptyTrips": "Aucun séjour enregistré — présence continue au Canada supposée depuis votre date de début.",
    "removeTrip": "Supprimer",
    "undo": "Annuler",
    "shareTool": "Partager cet outil",
    "backupJson": "Sauvegarder JSON",
    "restoreJson": "Restaurer JSON",
    "guideTitle": "Méthode de calcul IRCC",
    "guidePr": "Obligation de résidence RP (730 jours) : selon la LIPR art. 28, un résident permanent doit cumuler au moins 730 jours au Canada sur toute période mobile de 5 ans (ou pouvoir les atteindre d’ici son 5e anniversaire de RP).",
    "guideCit": "Présence effective pour la citoyenneté (1 095 jours) : selon la Loi sur la citoyenneté art. 5(1)c), 1 095 jours sont requis dans les 5 ans précédant la demande. Chaque jour admissible avant la RP compte pour 0,5 jour (max 365 j).",
    "guideTravel": "Jours de départ et de retour : le jour du départ et le jour du retour comptent comme des jours au Canada (0 jour d’absence pour un aller-retour le jour même ou d’une nuit). Les chevauchements sont fusionnés automatiquement.",
    "guidePrivacy": "Confidentialité et avis : toutes vos données restent dans ce navigateur. Estimation locale uniquement — vérifiez avec la calculatrice officielle d’IRCC avant de déposer une demande.",
    "lawReviewWarning": "La vérification périodique des règles était prévue le {date} ({authority}). Le calcul reste accessible — veuillez confirmer les règles en vigueur auprès d’IRCC."
  }
};

function matchLanguage(value) {
  if (!value) return null;
  const code = String(value).trim().toLowerCase().replaceAll('_', '-');
  if (code === 'auto') return null;
  if (code === 'fr' || code.startsWith('fr-')) return 'fr';
  if (code === 'en' || code.startsWith('en-')) return 'en';
  return null;
}

function detectLanguage(list, fallback) {
  const first = Array.isArray(list) && list.length ? list[0] : fallback;
  return matchLanguage(first) || 'en';
}


/* taione-share-result-i18n */
;(function(){
  var _sr = {"en":{"shareResult":"Share Result","shareCopied":"Result & link copied"},"zh-TW":{"shareResult":"分享結果","shareCopied":"已複製試算結果與連結"},"zh-HK":{"shareResult":"分享結果","shareCopied":"已複製試算結果與連結"},"zh-CN":{"shareResult":"分享结果","shareCopied":"已复制试算结果与链接"},"ja":{"shareResult":"結果を共有","shareCopied":"試算結果とリンクをコピーしました"},"ko":{"shareResult":"결과 공유","shareCopied":"계산 결과와 링크를 복사했습니다"},"de":{"shareResult":"Ergebnis teilen","shareCopied":"Ergebnis & Link kopiert"},"fr":{"shareResult":"Partager le résultat","shareCopied":"Résultat et lien copiés"},"es":{"shareResult":"Compartir resultado","shareCopied":"Resultado y enlace copiados"},"pt":{"shareResult":"Compartilhar resultado","shareCopied":"Resultado e link copiados"},"it":{"shareResult":"Condividi risultato","shareCopied":"Risultato e link copiati"},"nl":{"shareResult":"Resultaat delen","shareCopied":"Resultaat en link gekopieerd"},"sv":{"shareResult":"Dela resultat","shareCopied":"Resultat och länk kopierade"},"da":{"shareResult":"Del resultat","shareCopied":"Resultat og link kopieret"},"nb":{"shareResult":"Del resultat","shareCopied":"Resultat og lenke kopiert"},"no":{"shareResult":"Del resultat","shareCopied":"Resultat og lenke kopiert"},"pl":{"shareResult":"Udostępnij wynik","shareCopied":"Skopiowano wynik i link"},"ar":{"shareResult":"مشاركة النتيجة","shareCopied":"تم نسخ النتيجة والرابط"},"hi":{"shareResult":"परिणाम साझा करें","shareCopied":"परिणाम और लिंक कॉपी किए गए"},"id":{"shareResult":"Bagikan Hasil","shareCopied":"Hasil & tautan disalin"},"ms":{"shareResult":"Kongsi Hasil","shareCopied":"Hasil & pautan disalin"},"th":{"shareResult":"แชร์ผลลัพธ์","shareCopied":"คัดลอกผลลัพธ์และลิงก์แล้ว"},"vi":{"shareResult":"Chia sẻ kết quả","shareCopied":"Đã sao chép kết quả và liên kết"},"fil":{"shareResult":"Ibahagi ang Resulta","shareCopied":"Nakopya ang resulta at link"},"ru":{"shareResult":"Поделиться","shareCopied":"Результат и ссылка скопированы"},"tr":{"shareResult":"Sonucu Paylaş","shareCopied":"Sonuç ve bağlantı kopyalandı"},"bn":{"shareResult":"ফলাফল শেয়ার করুন","shareCopied":"ফলাফল ও লিঙ্ক কপি হয়েছে"}};
  if (typeof messages === 'object' && messages) {
    for (var _k in messages) {
      if (!Object.prototype.hasOwnProperty.call(messages, _k)) continue;
      var _t = _sr[_k] || _sr[_k.split('-')[0]] || _sr.en;
      var _o = messages[_k];
      if (!_o || typeof _o !== 'object') continue;
      var _add = {};
      if (!_o.shareResult) _add.shareResult = _t.shareResult;
      if (!_o.shareCopied) _add.shareCopied = _t.shareCopied;
      if (Object.keys(_add).length) {
        if (Object.isExtensible(_o)) Object.assign(_o, _add);
        else if (Object.isExtensible(messages)) messages[_k] = Object.freeze(Object.assign({}, _o, _add));
      }
    }
  }
})();
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { messages, matchLanguage, detectLanguage };
}
