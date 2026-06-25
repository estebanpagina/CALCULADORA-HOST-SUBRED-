# Sistemas de Davinson

## ¿Qué es esto? (explicado muy fácil)

Imagina que tienes una **caja grande de direcciones** para conectar computadores en internet (eso se llama **red**).

Esa caja es como un edificio con muchos apartamentos. Cada apartamento es una **dirección IP** (por ejemplo: `192.168.1.5`).

A veces el edificio es **demasiado grande** y tú solo necesitas unos pocos apartamentos. Entonces **partes el edificio en pedazos más pequeños**. Cada pedazo pequeño se llama **subred**.

Esta aplicación hace las cuentas por ti. Tú le dices cuántos computadores necesitas, y ella te dice cómo cortar la red.

---

## ¿Para qué sirve?

Sirve para responder preguntas como:

- "Tengo **24 computadores**. ¿Cómo divido la red?"
- "Quiero **8 subredes**. ¿Cuántos computadores caben en cada una?"
- "¿Cuál es la **máscara** y el **CIDR**?"

Todo eso lo calcula **solo**, sin que tú hagas matemáticas difíciles.

---

## ¿Cómo se usa? (paso a paso)

### 1. Abre la aplicación

Haz doble clic en el archivo **`index.html`**. Se abrirá en tu navegador (Chrome, Edge, Firefox…).

### 2. Elige cómo quieres calcular

Hay dos botones arriba:

| Botón | Significa |
|-------|-----------|
| **Por Hosts** | Tú sabes cuántos **computadores** necesitas |
| **Por Subredes** | Tú sabes cuántas **partes** quieres hacer |

### 3. Escribe tu red (opcional)

En **Red base** puedes poner algo como `192.168.1.0`.  
Es la dirección de partida. Si no la cambias, usa la que ya viene.

### 4. Escribe el número

- Si elegiste **Por Hosts**: escribe cuántos equipos necesitas (ejemplo: `24`).
- Si elegiste **Por Subredes**: escribe cuántas partes quieres. Debe ser: 2, 4, 8, 16, 32… (números que se duplican).

### 5. Pulsa "Calcular subredes"

¡Listo! Aparecen los resultados en tarjetas y una tabla abajo.

### 6. Si te equivocas

Pulsa **Limpiar** y empieza de nuevo.

---

## ¿Qué significa cada resultado?

Piensa en una **caja con 8 casillas** (el último número de la IP en Clase C):

| Palabra | Significa (fácil) |
|---------|-------------------|
| **Bits de host** | Cuántas casillas quedan para los computadores |
| **Bits de subred** | Cuántas casillas usaste para separar pedazos |
| **Subredes** | Cuántos pedazos hiciste |
| **Hosts por subred** | Cuántos computadores caben en cada pedazo |
| **Máscara** | La "regla" que dice qué parte es red y qué parte es computador |
| **CIDR** | Lo mismo que la máscara pero en forma corta (ejemplo: `/27`) |
| **Tamaño de bloque** | Cuántas direcciones ocupa cada pedazo |

---

## Ejemplo con 24 computadores

Tú escribes: **24** hosts.

La app piensa así:

1. Necesitas 24 computadores **más** 2 direcciones especiales (la red y el broadcast) = **26** en total.
2. Busca el número que multiplicado por 2 varias veces cubra 26 → es **32** (2×2×2×2×2).
3. Eso son **5 bits** para hosts.
4. Del octeto de 8 bits, sobran **3** para subredes.
5. Con 3 bits puedes hacer **8** subredes.
6. La máscara queda: **255.255.255.224**

| Resultado | Valor |
|-----------|-------|
| Bits de host | 5 |
| Bits de subred | 3 |
| Subredes | 8 |
| Hosts por subred | 30 |
| Máscara | 255.255.255.224 |
| CIDR | /27 |

---

## Archivos del proyecto

```
davinson/
├── index.html    ← La pantalla que ves
├── styles.css    ← Los colores y el diseño (estilo empresa)
├── script.js     ← El cerebro que hace las cuentas
└── README.md     ← Este archivo (la explicación)
```

No necesitas instalar nada. Solo HTML, CSS y JavaScript.

---

## Reglas importantes (para no confundirse)

1. **Solo redes Clase C** → empiezan con `192` hasta `223` (lo más común: `192.168.x.x`).
2. **Por subredes** → el número debe ser potencia de 2: 2, 4, 8, 16, 32, 64, 128.
3. **No uses números negativos** ni dejes el campo vacío.
4. Si algo está mal, verás un mensaje rojo. No salta una ventana fea.

---

## Modo claro y oscuro

Arriba a la derecha hay un botón para cambiar entre **Claro** y **Oscuro**.

Por defecto abre en modo **claro** (estilo empresa).

---

## ¿Quién puede usarla?

- Estudiantes del **SENA** aprendiendo redes
- Personas que estudian **subnetting**
- Ingenieros que quieren un cálculo rápido

---

## Autor y licencia

Proyecto educativo de subnetting.  
Puedes usarlo, modificarlo y aprender con él libremente.

---

## Resumen en una frase

> **Le dices cuántos computadores o cuántas partes quieres, y la app te dice cómo dividir la red IP.**

¡Eso es todo! 🎉
