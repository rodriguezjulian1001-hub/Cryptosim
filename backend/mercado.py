"""Motor de la simulación de mercado por usuario: gestiona rondas, precios, noticias, 
compras y ventas en memoria y sincroniza saldo, posiciones, precios, historial 
y operaciones con MySQL a través de repositorio.py.
"""
import math
import random

from .datos import (ACTIVOS, DURACIONES, LIMITE_MAX, LIMITE_MIN, NOTICIAS_NEG, NOTICIAS_POS,
                    SALDO_INICIAL, TRM)
from . import repositorio as repo
from .errores import ErrorOperacion


class Mercado:
    def __init__(self, uid=None):
        self.uid = uid                                         
        self.saldo = float(SALDO_INICIAL)
        self.tenencia, self.costo, self.precios = {}, {}, {}   # lo comprado y los últimos precios de cada activo
        if uid is not None:
            c = repo.cargar_cuenta(uid)
            self.saldo, self.tenencia, self.costo, self.precios = c["saldo"], c["tenencia"], c["costo"], c["precios"]
        self.corriendo, self.resultado, self.dur, self.total = False, None, 60, 600
        self.patr_inicio = 0.0
        self._armar()

    def _armar(self):
        """Prepara los precios de una ronda partiendo de los últimos precios guardados."""
        self.activos = []
        for a in ACTIVOS:
            base = a["usd"] * TRM
            p = min(max(self.precios.get(a["s"], base), base * LIMITE_MIN), base * LIMITE_MAX)
            self.activos.append(dict(a, base=base, inicial=p, precio=p, hist=[p], tendencia=0.0, impulso=0.0))
        self.por_simbolo = {a["s"]: a for a in self.activos}
        self.operaciones, self.registro = [], []
        self.tick_n, self.animo, self.noticia = 0, 0.0, None

    def patrimonio(self):
        return self.saldo + sum(self.tenencia.get(a["s"], 0) * a["precio"] for a in self.activos)

    def iniciar(self, dur):
        if self.corriendo:
            raise ErrorOperacion("Ya hay una ronda en marcha.")
        if dur not in DURACIONES:
            raise ErrorOperacion("Duración no válida. Elige de 1 a 5 minutos.")
        self._armar()
        self.dur, self.total, self.corriendo, self.resultado = dur, dur * 10, True, None
        self.patr_inicio = self.patrimonio()

    def avanzar(self):
        """Avanza 0,1 s. El navegador lo llama 10 veces por segundo mientras hay una ronda."""
        if not self.corriendo:
            return
        self.tick_n += 1
        t, T = self.tick_n, self.total
        if t % max(30, T // 5) == 1:
            self.animo = (random.random() * 2 - 1) * .0009
        if t % max(20, T // 8) == 10 and random.random() < .85:
            self._noticia()
        kd, kn = 150 / T, math.sqrt(150 / T)      
        for a in self.activos:
            if t % max(15, T // 10) == 0:
                a["tendencia"] = (random.random() * 2 - 1) * .0007
            r = (self.animo * a["b"] + a["tendencia"]) * kd + random.gauss(0, 1) * a["v"] * kn + a["impulso"]
            a["impulso"] *= .8
            a["precio"] = min(max(a["precio"] * (1 + r), a["base"] * LIMITE_MIN), a["base"] * LIMITE_MAX)
            a["hist"].append(a["precio"])
        if t >= T:
            self.terminar()

    def _noticia(self):
        a = random.choice(self.activos)
        sube = random.random() < .5
        a["impulso"] += (1 if sube else -1) * (.006 + random.random() * .006)
        self.noticia = {"s": a["s"], "texto": random.choice(NOTICIAS_POS if sube else NOTICIAS_NEG).format(n=a["n"]),
                        "sube": sube}

    def terminar(self):
        """Cierra la ronda: guarda los precios finales y el resultado. Lo comprado sigue en la cuenta."""
        if not self.corriendo:
            return
        self.corriendo = False
        for a in self.activos:
            self.precios[a["s"]] = a["precio"]
        final, ini = self.patrimonio(), self.patr_inicio
        mejor = max(self.activos, key=lambda a: a["precio"] / a["inicial"])
        self.resultado = {"dur": self.dur, "tiempo": self.tick_n / 10, "inicial": ini, "final": final,
                          "ganancia": final - ini, "pct": (final - ini) / ini if ini else 0.0,
                          "mejor": {"n": mejor["n"], "cambio": mejor["precio"] / mejor["inicial"] - 1},
                          "ops": list(self.operaciones), "gananciaTotal": final - SALDO_INICIAL}
        if self.uid is not None:
            try:
                repo.guardar_ronda(self.uid, self.resultado, self.precios)
            except Exception as e:                    
                print("No se pudo guardar la ronda en la base de datos:", repr(e))

    def reiniciar_cuenta(self):
        """Vuelve a $10.000.000 sin inversiones. El historial de rondas se conserva."""
        if self.corriendo:
            self.terminar()                           # la ronda en curso también queda en el historial
        if self.uid is not None:
            repo.reiniciar_cuenta(self.uid)
        self.saldo, self.tenencia, self.costo, self.precios = float(SALDO_INICIAL), {}, {}, {}
        self.corriendo, self.resultado = False, None
        self._armar()


    def historial(self):
        return repo.historial(self.uid) if self.uid is not None else []

    def borrar_historial(self):
        if self.uid is not None:
            repo.borrar_historial(self.uid)

    def _activo(self, sym):
        a = self.por_simbolo.get(sym)
        if a is None:
            raise ErrorOperacion("Activo desconocido.")
        return a

    def _validar(self, qty):
        if not self.corriendo:
            raise ErrorOperacion("Solo puedes comprar y vender durante una ronda. Pulsa «Empezar ronda».")
        if isinstance(qty, bool) or not isinstance(qty, int) or qty < 1:
            raise ErrorOperacion("La cantidad debe ser un número entero mayor que 0.")

    def _op(self, tipo, a, qty, monto, ganancia):
        return {"tick": self.tick_n, "tipo": tipo, "sym": a["s"], "nombre": a["n"], "t": a["t"], "qty": qty,
                "monto": monto, "ganancia": ganancia, "precio": a["precio"]}

    def _aplicar(self, sym, saldo, cant, costo, op):
        """Primero guarda en MySQL; solo si se guardó cambia lo que ve el usuario (así nunca quedan desfasados)."""
        if self.uid is not None:
            repo.guardar_operacion(self.uid, saldo, sym, cant, costo, op)
        self.saldo = saldo
        if cant > 0:
            self.tenencia[sym], self.costo[sym] = cant, costo
        else:
            self.tenencia.pop(sym, None)
            self.costo.pop(sym, None)
        self.operaciones.append(op)
        self.registro.insert(0, op)

    def comprar(self, sym, qty):
        a = self._activo(sym)
        self._validar(qty)
        costo = qty * a["precio"]
        if costo > self.saldo + .5:
            raise ErrorOperacion(f"No puedes comprar {a['n']}: ese monto supera tu saldo disponible.")
        self._aplicar(sym, max(0.0, self.saldo - costo), self.tenencia.get(sym, 0) + qty,
                      self.costo.get(sym, 0.0) + costo, self._op("c", a, qty, costo, 0.0))

    def vender(self, sym, qty):
        a = self._activo(sym)
        self._validar(qty)
        h = self.tenencia.get(sym, 0)
        if h <= 0:
            raise ErrorOperacion(f"No tienes {a['n']} para vender.")
        qty = min(qty, h)
        ingreso = qty * a["precio"]
        parte = self.costo.get(sym, 0.0) * qty / h
        cant, cst = h - qty, self.costo.get(sym, 0.0) - parte
        self._aplicar(sym, self.saldo + ingreso, cant, cst, self._op("v", a, qty, ingreso, ingreso - parte))


    def _grafico(self, sel):
        h, n = sel["hist"], len(sel["hist"])
        paso = max(1, math.ceil(n / 600))                     
        idx = list(range(0, n, paso))
        if idx[-1] != n - 1:
            idx.append(n - 1)
        return {"s": sel["s"], "idx": idx, "hist": [h[i] for i in idx],
                "operaciones": [{"i": o["tick"], "tipo": o["tipo"], "p": o["precio"]}
                                for o in self.operaciones if o["sym"] == sel["s"]]}

    def estado(self, sym=None):
        sel = self.por_simbolo.get(sym) or self.activos[0]
        patr = self.patrimonio()
        animo = "optimista" if self.animo > .0003 else "pesimista" if self.animo < -.0003 else "tranquilo"
        activos = [{"s": a["s"], "n": a["n"], "t": a["t"], "d": a["d"], "dom": a["dom"], "precio": a["precio"],
                    "inicial": a["inicial"], "tenencia": self.tenencia.get(a["s"], 0),
                    "valor": self.tenencia.get(a["s"], 0) * a["precio"], "costo": self.costo.get(a["s"], 0.0)}
                   for a in self.activos]
        return {"corriendo": self.corriendo, "tick": self.tick_n, "total": self.total, "dur": self.dur,
                "saldo": self.saldo, "invertido": patr - self.saldo, "patrimonio": patr,
                "saldoInicial": SALDO_INICIAL, "ganancia": patr - SALDO_INICIAL,
                "gananciaRonda": patr - self.patr_inicio if self.corriendo else 0.0,
                "animo": animo, "noticia": self.noticia, "activos": activos,
                "posiciones": [a for a in activos if a["tenencia"] > 0], "grafico": self._grafico(sel),
                "registro": self.registro, "resultado": self.resultado}


class Juegos:
    """Mantiene un Mercado en memoria por cada usuario."""

    def __init__(self):
        self.por_usuario = {}

    def de(self, usuario):
        if usuario["id"] not in self.por_usuario:
            self.por_usuario[usuario["id"]] = Mercado(usuario["id"])
        return self.por_usuario[usuario["id"]]
