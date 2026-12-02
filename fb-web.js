// Puente web: hace en el navegador (iPhone, computadora) lo mismo que la app de Android hace con window.Android:
// cuentas de Firebase (correo y Google) y Recomendados. Si no hay internet o Firebase no carga, la app sigue sin cuenta.
(function () {
  if (window.Android || !window.firebase || !window.FIREBASE_WEB) return;
  var app, auth, db;
  try { app = firebase.initializeApp(window.FIREBASE_WEB); auth = firebase.auth(); db = firebase.firestore(); } catch (e) { return; }
  try { auth.useDeviceLanguage(); } catch (e) {}
  function user() {
    var u = auth.currentUser;
    return { configurado: true, google: true, web: true, email: u ? u.email : null, nombre: u && u.displayName ? u.displayName : null };
  }
  function avisar(err) { setTimeout(function () { window.onCuenta && window.onCuenta(user(), err || ""); }, 0); }
  function traducir(e) {
    var c = (e && e.code) || "", m = (e && e.message) || String(e);
    if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return "INVALID_LOGIN";
    if (/popup-closed|cancelled-popup|user-cancelled/.test(c)) return "cancel";
    return c + " " + c.replace(/-/g, " ") + " " + m;
  }
  function hecho(p) { p.then(function () { avisar(""); }, function (e) { avisar(traducir(e)); }); }
  var listo = false;
  auth.onAuthStateChanged(function () { if (listo) avisar(""); else { listo = true; avisar(""); } });
  auth.getRedirectResult().catch(function (e) { avisar(traducir(e)); });
  window.Android = {
    web: true,
    usuario: function () { return JSON.stringify(user()); },
    crearCuenta: function (c, p) { hecho(auth.createUserWithEmailAndPassword(c, p)); },
    entrar: function (c, p) { hecho(auth.signInWithEmailAndPassword(c, p)); },
    olvideClave: function (c) { hecho(auth.sendPasswordResetEmail(c)); },
    salir: function () { hecho(auth.signOut()); },
    eliminarCuenta: function () { var u = auth.currentUser; if (!u) return avisar("no hay cuenta"); hecho(u.delete()); },
    entrarGoogle: function () {
      var prov = new firebase.auth.GoogleAuthProvider();
      auth.signInWithPopup(prov).then(function () { avisar(""); }, function (e) {
        if (/popup-blocked|operation-not-supported/.test(e && e.code)) return auth.signInWithRedirect(prov);
        avisar(traducir(e));
      });
    },
    recomendadosGuardados: function () { try { return localStorage.getItem("despensa.reco") || "[]"; } catch (e) { return "[]"; } },
    pedirRecomendados: function () {
      db.collection("recomendados").get().then(function (q) {
        var arr = [];
        q.forEach(function (d) {
          var x = d.data(); if (x.activo === false) return; var o = {};
          ["titulo", "texto", "imagen", "enlace", "cupon", "marca"].forEach(function (k) { if (x[k] != null) o[k] = String(x[k]); });
          if (typeof x.orden === "number") o.orden = x.orden;
          arr.push(o);
        });
        try { localStorage.setItem("despensa.reco", JSON.stringify(arr)); } catch (e) {}
        window.onRecomendados && window.onRecomendados(arr);
      }).catch(function () {});
    },
    premium: function () {}
  };
})();
