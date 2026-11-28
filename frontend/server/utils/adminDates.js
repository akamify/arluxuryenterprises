const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' });
export const indiaDateKey = (date = new Date()) => formatter.format(new Date(date));
export const indiaDayStart = (date = new Date()) => new Date(indiaDateKey(date) + 'T00:00:00+05:30');
