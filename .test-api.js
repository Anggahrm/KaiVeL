const https = require('https')

const options = {
  hostname: 'api.shngm.io',
  path: '/v1/manga/list?page=1&page_size=1&sort=popularity',
  method: 'GET',
  headers: {
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'en-US,en;q=0.9',
    'Origin': 'https://app.shinigami.asia',
    'Referer': 'https://app.shinigami.asia/',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Sec-Fetch-Dest': 'empty',
    'Sec-Fetch-Mode': 'cors',
    'Sec-Fetch-Site': 'cross-site',
    'DNT': '1',
  }
}

const req = https.request(options, res => {
  let data = ''
  res.on('data', c => data += c)
  res.on('end', () => {
    console.log('Status:', res.statusCode)
    if (res.statusCode === 200) {
      try {
        const json = JSON.parse(data)
        console.log('API OK! Total:', json.meta?.total_record)
        console.log('First item:', json.data?.[0]?.title)
      } catch { console.log('Response (non-JSON):', data.slice(0, 200)) }
    } else {
      console.log('Response:', data.slice(0, 300))
    }
  })
})
req.on('error', e => console.error('Error:', e.message))
req.end()
