""" Define el saldo inicial en pesos colombianos, la tasa de referencia USD a COP,
las duraciones permitidas de ronda, los límites de variación de precios, el
listado de criptomonedas y acciones con sus parámetros de comportamiento y las
plantillas de noticias alcistas y bajistas."""

SALDO_INICIAL = 10_000_000                    # pesos colombianos (COP) que recibe cada cuenta nueva
TRM = 4000                                    # cambio aproximado USD -> COP (precios de práctica)
DURACIONES = (60, 120, 180, 240, 300)         # segundos permitidos por ronda: de 1 a 5 minutos
LIMITE_MIN, LIMITE_MAX = 0.3, 3.0             # el precio nunca baja de 0,3x ni sube de 3x su valor base

_C, _A = "Cripto", "Acción"
# símbolo, nombre, tipo, descripción, dominio (para el logo), precio base USD, volatilidad, sensibilidad al mercado
_ACTIVOS = [
    ("BTC", "Bitcoin", _C, "la criptomoneda más famosa", "bitcoin.org", 67000, .008, 1.4),
    ("ETH", "Ethereum", _C, "la segunda más grande, base de muchas apps", "ethereum.org", 3400, .009, 1.5),
    ("BNB", "BNB", _C, "la moneda de la plataforma Binance", "bnbchain.org", 600, .009, 1.4),
    ("XRP", "XRP", _C, "pensada para pagos entre bancos", "xrpl.org", .6, .010, 1.6),
    ("SOL", "Solana", _C, "una red rápida y barata", "solana.com", 170, .011, 1.8),
    ("ADA", "Cardano", _C, "criptomoneda con enfoque académico", "cardano.org", .45, .011, 1.7),
    ("DOGE", "Dogecoin", _C, "la moneda del perrito, muy cambiante", "dogecoin.com", .15, .013, 2.0),
    ("AVAX", "Avalanche", _C, "red rápida para aplicaciones financieras", "avax.network", 35, .012, 1.8),
    ("DOT", "Polkadot", _C, "conecta distintas redes de criptomonedas", "polkadot.network", 7, .011, 1.7),
    ("LTC", "Litecoin", _C, "una versión más rápida de Bitcoin", "litecoin.org", 85, .009, 1.4),
    ("LINK", "Chainlink", _C, "lleva datos del mundo real a las criptomonedas", "chain.link", 15, .011, 1.7),
    ("AAPL", "Apple", _A, "iPhone, Mac y servicios", "apple.com", 230, .004, .8),
    ("MSFT", "Microsoft", _A, "Windows, Office y la nube", "microsoft.com", 420, .004, .9),
    ("GOOGL", "Google", _A, "buscador, YouTube y Android", "google.com", 170, .005, 1.0),
    ("AMZN", "Amazon", _A, "tienda en línea y servicios en la nube", "amazon.com", 185, .004, .9),
    ("META", "Meta", _A, "Facebook, Instagram y WhatsApp", "meta.com", 520, .006, 1.2),
    ("NFLX", "Netflix", _A, "series y películas por internet", "netflix.com", 680, .006, 1.1),
    ("TSLA", "Tesla", _A, "autos eléctricos", "tesla.com", 250, .008, 1.3),
    ("NVDA", "Nvidia", _A, "chips para inteligencia artificial", "nvidia.com", 130, .007, 1.2),
    ("AMD", "AMD", _A, "procesadores para computadores y videojuegos", "amd.com", 150, .008, 1.3),
    ("INTC", "Intel", _A, "procesadores para computadores", "intel.com", 22, .006, 1.0),
    ("ORCL", "Oracle", _A, "software y bases de datos para empresas", "oracle.com", 170, .005, .9),
    ("ADBE", "Adobe", _A, "Photoshop, PDF y programas de diseño", "adobe.com", 520, .005, 1.0),
    ("CRM", "Salesforce", _A, "programas en la nube para vender", "salesforce.com", 280, .005, 1.0),
    ("IBM", "IBM", _A, "tecnología y computación para empresas", "ibm.com", 220, .004, .7),
    ("CSCO", "Cisco", _A, "equipos de redes e internet", "cisco.com", 55, .004, .7),
    ("QCOM", "Qualcomm", _A, "chips para celulares", "qualcomm.com", 170, .006, 1.1),
    ("PYPL", "PayPal", _A, "pagos por internet", "paypal.com", 70, .006, 1.1),
    ("UBER", "Uber", _A, "viajes y domicilios por aplicación", "uber.com", 75, .006, 1.1),
    ("ABNB", "Airbnb", _A, "alojamientos y viajes", "airbnb.com", 130, .006, 1.1),
    ("SPOT", "Spotify", _A, "música y podcasts por internet", "spotify.com", 400, .007, 1.2),
    ("DIS", "Disney", _A, "cine, parques y Disney+", "disney.com", 100, .004, .8),
    ("NKE", "Nike", _A, "ropa y zapatos deportivos", "nike.com", 90, .004, .8),
    ("SBUX", "Starbucks", _A, "cafeterías en todo el mundo", "starbucks.com", 95, .004, .8),
    ("MCD", "McDonald’s", _A, "comida rápida", "mcdonalds.com", 290, .003, .6),
    ("KO", "Coca-Cola", _A, "bebidas, un negocio muy estable", "coca-cola.com", 63, .0025, .5),
    ("PEP", "PepsiCo", _A, "bebidas y snacks como Pepsi y Doritos", "pepsico.com", 165, .0025, .5),
    ("WMT", "Walmart", _A, "supermercados y tiendas por todo el mundo", "walmart.com", 85, .003, .5),
    ("COST", "Costco", _A, "tiendas de compras al por mayor", "costco.com", 900, .004, .7),
    ("HD", "Home Depot", _A, "herramientas y materiales para el hogar", "homedepot.com", 380, .004, .8),
    ("JPM", "JPMorgan", _A, "uno de los bancos más grandes del mundo", "jpmorganchase.com", 230, .004, .9),
    ("V", "Visa", _A, "pagos con tarjeta", "visa.com", 285, .004, .8),
    ("MA", "Mastercard", _A, "pagos con tarjeta", "mastercard.com", 480, .004, .8),
    ("BA", "Boeing", _A, "aviones comerciales", "boeing.com", 170, .007, 1.2),
    ("TM", "Toyota", _A, "autos de todo tipo", "toyota.com", 190, .004, .8),
    ("XOM", "ExxonMobil", _A, "petróleo y gas", "exxonmobil.com", 115, .004, .8),
    ("PFE", "Pfizer", _A, "medicinas y vacunas", "pfizer.com", 28, .004, .6),
    ("JNJ", "Johnson & Johnson", _A, "salud, medicinas y productos de cuidado", "jnj.com", 155, .003, .5),
    ("EC", "Ecopetrol", _A, "la petrolera de Colombia", "ecopetrol.com.co", 10, .006, 1.0),
    ("CIB", "Bancolombia", _A, "uno de los bancos más grandes de Colombia", "bancolombia.com", 38, .005, .9),
    ("MELI", "MercadoLibre", _A, "la gran tienda en línea de Latinoamérica", "mercadolibre.com", 2000, .006, 1.1),
    ("NU", "Nu Holdings", _A, "Nubank, el banco digital", "nu.com.br", 12, .007, 1.2),
]
ACTIVOS = [dict(zip(("s", "n", "t", "d", "dom", "usd", "v", "b"), a)) for a in _ACTIVOS]

NOTICIAS_POS = [
    "Buenas noticias: {n} vendió más de lo esperado. Mucha gente quiere comprar y su precio sube.",
    "Un inversionista grande compró mucho de {n}. Eso suele hacer subir el precio.",
    "{n} presentó algo nuevo que gustó mucho. Su precio sube.",
    "Expertos recomiendan comprar {n}. Más gente compra y el precio sube.",
]
NOTICIAS_NEG = [
    "Malas noticias: {n} ganó menos dinero de lo esperado. Su precio baja.",
    "Mucha gente está vendiendo {n} a la vez. Cuando todos venden, el precio baja.",
    "{n} tiene problemas con las autoridades. Los inversionistas se asustan y el precio baja.",
    "{n} sufrió una falla de seguridad. La gente pierde confianza y su precio baja.",
]
