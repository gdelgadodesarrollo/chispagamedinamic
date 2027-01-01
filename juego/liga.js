export const BASE_ELO = 1000, FACTOR = 32, META = 500;
export const temporada = (d = new Date()) => d.getUTCFullYear()+'-T'+(1+Math.floor(d.getUTCMonth()/3));
export const rango = n => n>=1600?'Estelar':n>=1400?'Diamante':n>=1200?'Oro':n>=1000?'Plata':'Bronce';
export const cambio = (a,b,gana) => Math.round(FACTOR*(Number(gana)-1/(1+10**((b-a)/400))));
export const semana = (ms=Date.now()) => Math.floor((ms+3*86400000)/604800000);
