/**
 * Google Apps Script для приема заявок из VK Mini App
 * 
 * ИНСТРУКЦИЯ ПО НАСТРОЙКЕ:
 * 1. Откройте Google Sheets
 * 2. Создайте новую таблицу "Заявки на кухни"
 * 3. Инструменты → Редактор скриптов
 * 4. Вставьте этот код
 * 5. Развертывание → Новое развертывание
 * 6. Тип: Веб-приложение
 * 7. Доступ: Все (даже анонимные)
 * 8. Скопируйте URL веб-приложения
 * 9. Вставьте URL в js/form.js (переменная BACKEND_URL)
 */

/**
 * Обработка POST запроса
 * @param {Object} e - Event object
 * @returns {Object} Response
 */
function doPost(e) {
  try {
    // Получаем данные
    const data = JSON.parse(e.postData.contents);
    
    // Получаем активную таблицу
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    
    // Если это первая строка, добавляем заголовки
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        'Дата и время',
        'Имя',
        'Телефон',
        'Адрес',
        'Желаемая дата замера',
        'Комментарий',
        'Планировка',
        'Размер (м²)',
        'Сегмент',
        'Цена',
        'Бонусы',
        'ID пользователя VK',
        'Реферал',
        'Статус'
      ]);
    }
    
    // Добавляем данные заявки
    sheet.appendRow([
      new Date(data.timestamp).toLocaleString('ru-RU'),
      data.name,
      data.phone,
      data.address,
      data.date || 'Не указана',
      data.comment || 'Нет комментариев',
      data.calculation.layout,
      data.calculation.size,
      data.calculation.segment,
      data.calculation.priceNumber,
      data.bonus,
      data.userId,
      data.referralId || 'Нет',
      'Новая'
    ]);
    
    // Отправляем уведомление (опционально)
    sendEmailNotification(data);
    
    // Возвращаем успешный ответ
    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'Заявка принята'
      }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    // Логируем ошибку
    Logger.log('Error: ' + error.toString());
    
    // Возвращаем ошибку
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        message: 'Ошибка: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Обработка GET запроса (для тестирования)
 * @returns {Object} Response
 */
function doGet() {
  return ContentService
    .createTextOutput('VK Kitchen App Backend is running')
    .setMimeType(ContentService.MimeType.TEXT);
}

/**
 * Отправка email уведомления
 * @param {Object} data - Order data
 */
function sendEmailNotification(data) {
  try {
    // TODO: Замените на ваш email
    const emailAddress = 'your-email@example.com';
    
    const subject = '🔔 Новая заявка на замер кухни';
    
    const message = `
Новая заявка на замер кухни:

👤 Клиент: ${data.name}
📞 Телефон: ${data.phone}
📍 Адрес: ${data.address}
📅 Желаемая дата: ${data.date || 'Не указана'}

📊 Расчет:
Планировка: ${data.calculation.layout}
Размер: ${data.calculation.size}
Сегмент: ${data.calculation.segment}
Стоимость: ${data.calculation.price}

💬 Комментарий: ${data.comment || 'Нет'}

💰 Бонусы клиента: ${data.bonus} ₽
🆔 VK ID: ${data.userId}
👥 Реферал: ${data.referralId || 'Нет'}

⏰ Время заявки: ${new Date(data.timestamp).toLocaleString('ru-RU')}
    `;
    
    MailApp.sendEmail(emailAddress, subject, message);
    
  } catch (error) {
    Logger.log('Email notification error: ' + error.toString());
  }
}

/**
 * Функция для автоматической отправки уведомлений в Telegram (опционально)
 * @param {Object} data - Order data
 */
function sendTelegramNotification(data) {
  try {
    // TODO: Замените на ваш Telegram Bot Token и Chat ID
    const botToken = 'YOUR_BOT_TOKEN';
    const chatId = 'YOUR_CHAT_ID';
    
    const message = `
🔔 *Новая заявка на замер кухни*

👤 *Клиент:* ${data.name}
📞 *Телефон:* ${data.phone}
📍 *Адрес:* ${data.address}
📅 *Дата:* ${data.date || 'Не указана'}

📊 *Расчет:*
Планировка: ${data.calculation.layout}
Размер: ${data.calculation.size}
Цена: ${data.calculation.price}

💬 ${data.comment || 'Без комментариев'}
    `;
    
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    
    const payload = {
      chat_id: chatId,
      text: message,
      parse_mode: 'Markdown'
    };
    
    const options = {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload)
    };
    
    UrlFetchApp.fetch(url, options);
    
  } catch (error) {
    Logger.log('Telegram notification error: ' + error.toString());
  }
}

/**
 * Функция для получения статистики заявок
 * @returns {Object} Statistics
 */
function getStatistics() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const data = sheet.getDataRange().getValues();
  
  // Пропускаем заголовок
  const orders = data.slice(1);
  
  return {
    total: orders.length,
    today: orders.filter(row => {
      const orderDate = new Date(row[0]);
      const today = new Date();
      return orderDate.toDateString() === today.toDateString();
    }).length,
    thisWeek: orders.filter(row => {
      const orderDate = new Date(row[0]);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return orderDate >= weekAgo;
    }).length,
    avgPrice: orders.reduce((sum, row) => sum + (row[9] || 0), 0) / orders.length
  };
}
