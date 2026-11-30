import { useEffect, useState } from 'react';
import api from '../api/axiosClient';

// Datos de la optica: se piden una vez y se comparten entre paginas
const RESPALDO = { name: 'Óptica Sinú Visión', address: 'Calle 27 # 5-40, Centro, Montería', phone: '(604) 789 1234', whatsapp: '573001112233', demo: true };
let cache = null;

export function useClinica() {
  const [clinica, setClinica] = useState(cache || RESPALDO);
  useEffect(() => {
    if (cache) return;
    api.get('/clinic').then(({ data }) => { cache = { ...RESPALDO, ...data, name: RESPALDO.name }; setClinica(cache); }).catch(() => {});
  }, []);
  return clinica;
}

export const enlaceWhatsApp = (numero, texto = '') => `https://wa.me/${numero}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
