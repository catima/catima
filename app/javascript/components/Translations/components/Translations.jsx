import 'es6-shim';
import {translations} from "../../../../assets/i18n/translations";
import {defaultMessages} from "../../../../assets/i18n/default";

const messages = translations[document.querySelector('html').getAttribute('lang')] || defaultMessages;

const Translations = {
  messages,
  month_names: [
    messages["month_names.january"] ?? 'January',
    messages["month_names.february"] ?? 'February',
    messages["month_names.march"] ?? 'March',
    messages["month_names.april"] ?? 'April',
    messages["month_names.may"] ?? 'May',
    messages["month_names.june"] ?? 'June',
    messages["month_names.july"] ?? 'July',
    messages["month_names.august"] ?? 'August',
    messages["month_names.september"] ?? 'September',
    messages["month_names.october"] ?? 'October',
    messages["month_names.november"] ?? 'November',
    messages["month_names.december"] ?? 'December',
  ],
};

export default Translations;
