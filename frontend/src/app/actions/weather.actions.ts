'use server';

/**
 * Busca o clima atual via OpenWeather API (Server-side proxy)
 */
export async function fetchCurrentWeather(lat: number, lon: number) {
  const API_KEY = process.env.OPENWEATHER_API_KEY || process.env.NEXT_PUBLIC_OPENWEATHER_API_KEY;
  if (!API_KEY) {
    return { success: false, error: 'Chave da API OpenWeather não configurada no servidor (.env.local).' };
  }
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=pt_br`;

  try {
    const response = await fetch(url, { next: { revalidate: 3600 } });
    if (!response.ok) throw new Error('Falha ao consultar clima');
    
    const data = await response.json();
    
    // 1. Extrair ID do Clima (OpenWeather Code)
    const weatherId = data.weather[0].id;
    const temp = data.main.temp;

    // 2. Mapear para o padrão Serra Sul (RDOForm Icons)
    let climaSugerido = '☀️ Sol';
    let soloSugerido = 'Seco';

    if (weatherId >= 200 && weatherId < 300) {
      climaSugerido = '⛈️ Tempestade';
      soloSugerido = 'Lamoso';
    } else if (weatherId >= 300 && weatherId < 600) {
      climaSugerido = '🌧️ Chuva';
      soloSugerido = 'Molhado';
    } else if (weatherId >= 801 && weatherId < 805) {
      climaSugerido = '☁️ Nublado';
      soloSugerido = 'Úmido';
    }

    return { 
      success: true, 
      clima: climaSugerido, 
      solo: soloSugerido, 
      temp, 
      cidade: data.name 
    };

  } catch (error: any) {
    console.error('Erro na Weather API:', error);
    return { success: false, error: 'GPS ativo, mas sem dados de satélite.' };
  }
}
