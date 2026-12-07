/* XLACK GYM — Realistic Studio Human Animator & Dark-Red Interactive Anatomy Model */
(function () {
  var POSES = {
    push: {
      eq: "mat", face: 1,
      a: [174, 82, 152, 92, 94, 108, 150, 112, 154, 132, 62, 120, 32, 132],
      b: [174, 108, 152, 114, 94, 119, 134, 112, 154, 132, 62, 126, 32, 132]
    },
    bench: {
      eq: "benchbar", face: -1,
      a: [52, 86, 70, 92, 122, 94, 72, 68, 72, 46, 152, 98, 156, 132],
      b: [52, 86, 70, 92, 122, 94, 86, 100, 74, 80, 152, 98, 156, 132]
    },
    fly: {
      eq: "benchdb", face: -1,
      a: [52, 86, 70, 92, 122, 94, 72, 69, 72, 48, 152, 98, 156, 132],
      b: [52, 86, 70, 92, 122, 94, 62, 102, 50, 94, 152, 98, 156, 132]
    },
    mpress: {
      eq: "machine", face: 1,
      a: [94, 42, 96, 58, 102, 94, 112, 74, 128, 66, 138, 96, 140, 132],
      b: [94, 42, 96, 58, 102, 94, 124, 64, 152, 62, 138, 96, 140, 132]
    },
    dips: {
      eq: "dipbar", face: 1,
      a: [108, 36, 106, 52, 104, 84, 92, 68, 92, 86, 118, 104, 110, 126],
      b: [108, 54, 106, 70, 104, 98, 82, 72, 92, 86, 122, 114, 112, 130]
    },
    skull: {
      eq: "benchbar", face: -1,
      a: [52, 86, 70, 92, 122, 94, 70, 68, 70, 46, 152, 98, 156, 132],
      b: [52, 86, 70, 92, 122, 94, 70, 68, 46, 78, 152, 98, 156, 132]
    },
    ohe: {
      eq: "db", face: 1,
      a: [110, 26, 110, 44, 110, 78, 112, 24, 112, 8, 110, 106, 110, 132],
      b: [110, 26, 110, 44, 110, 78, 112, 24, 96, 36, 110, 106, 110, 132]
    },
    curl: {
      eq: "db", face: 1,
      a: [108, 26, 106, 44, 106, 78, 106, 64, 110, 84, 108, 106, 108, 132],
      b: [108, 26, 106, 44, 106, 78, 110, 64, 122, 46, 108, 106, 108, 132]
    },
    bandcurl: {
      eq: "band", face: 1,
      a: [110, 26, 110, 44, 110, 78, 108, 64, 112, 84, 110, 106, 110, 132],
      b: [110, 26, 110, 44, 110, 78, 110, 64, 124, 46, 110, 106, 110, 132]
    },
    wcurl: {
      eq: "wristbench", face: 1,
      a: [94, 42, 94, 58, 92, 92, 106, 82, 128, 86, 124, 96, 126, 132],
      b: [94, 42, 94, 58, 92, 92, 106, 82, 126, 73, 124, 96, 126, 132]
    },
    pinch: {
      eq: "plate", face: 1,
      a: [110, 26, 110, 44, 110, 78, 116, 62, 124, 80, 110, 106, 110, 132],
      b: [110, 26, 110, 44, 110, 78, 124, 56, 138, 66, 110, 106, 110, 132]
    },
    plateflip: {
      eq: "plate", face: 1,
      a: [108, 26, 108, 44, 108, 78, 114, 62, 132, 66, 108, 106, 108, 132],
      b: [108, 26, 108, 44, 108, 78, 116, 56, 134, 46, 108, 106, 108, 132]
    },
    kbclean: {
      eq: "kb", face: 1,
      a: [112, 32, 112, 50, 106, 82, 118, 68, 120, 92, 114, 108, 112, 132],
      b: [110, 26, 110, 44, 110, 78, 116, 60, 122, 42, 110, 106, 110, 132]
    },
    pvcstretch: {
      eq: "pvc", face: 1,
      a: [108, 26, 108, 44, 108, 78, 120, 56, 138, 56, 108, 106, 108, 132],
      b: [108, 26, 108, 44, 108, 78, 120, 56, 136, 62, 108, 106, 108, 132]
    },
    pull: {
      eq: "pullbar", face: 1,
      a: [110, 42, 110, 58, 110, 90, 118, 36, 122, 18, 108, 112, 104, 130],
      b: [110, 24, 110, 40, 110, 74, 126, 52, 122, 18, 108, 96, 104, 116]
    },
    row: {
      eq: "bar", face: 1,
      a: [142, 54, 128, 62, 86, 76, 128, 84, 128, 104, 98, 104, 96, 132],
      b: [142, 54, 128, 62, 86, 76, 106, 66, 114, 82, 98, 104, 96, 132]
    },
    srow: {
      eq: "cable", face: 1,
      a: [94, 42, 96, 58, 102, 92, 118, 60, 142, 62, 132, 98, 160, 108],
      b: [88, 42, 90, 58, 102, 92, 74, 68, 98, 72, 132, 98, 160, 108]
    },
    dl: {
      eq: "bar", face: 1,
      a: [134, 52, 122, 62, 84, 78, 122, 84, 122, 106, 106, 104, 106, 132],
      b: [110, 26, 110, 44, 110, 78, 110, 65, 112, 85, 110, 106, 110, 132]
    },
    press: {
      eq: "bar", face: 1,
      a: [108, 26, 108, 44, 108, 78, 118, 56, 114, 38, 108, 106, 108, 132],
      b: [108, 26, 108, 44, 108, 78, 112, 26, 112, 8, 108, 106, 108, 132]
    },
    lat: {
      eq: "db", face: 1,
      a: [110, 26, 110, 44, 110, 78, 112, 64, 114, 84, 110, 106, 110, 132],
      b: [110, 26, 110, 44, 110, 78, 134, 45, 156, 44, 110, 106, 110, 132],
      aOpt: { e2: [96, 64], w2: [94, 84] },
      bOpt: { e2: [86, 45], w2: [64, 44] }
    },
    squat: {
      eq: "bar", face: 1,
      a: [112, 26, 110, 44, 106, 78, 116, 56, 104, 40, 110, 106, 108, 132],
      b: [106, 50, 100, 66, 80, 96, 108, 74, 94, 58, 126, 98, 110, 132]
    },
    lunge: {
      eq: "db", face: 1,
      a: [110, 26, 110, 44, 110, 78, 110, 64, 112, 84, 112, 106, 112, 132],
      b: [116, 42, 114, 58, 110, 90, 112, 76, 114, 96, 142, 96, 142, 132],
      aOpt: { k2: [106, 106], f2: [104, 132] },
      bOpt: { k2: [86, 124], f2: [66, 132] }
    },
    bridge: {
      eq: "mat", face: 1,
      a: [44, 122, 64, 124, 110, 124, 80, 128, 98, 132, 142, 104, 152, 132],
      b: [44, 122, 64, 120, 112, 98, 80, 128, 98, 132, 142, 100, 152, 132]
    },
    calf: {
      eq: "step", face: 1,
      a: [110, 28, 110, 46, 110, 80, 112, 66, 114, 84, 112, 106, 112, 132],
      b: [110, 16, 110, 34, 110, 68, 112, 54, 114, 72, 112, 94, 112, 122]
    },
    plank: {
      eq: "mat", face: 1,
      a: [176, 96, 154, 102, 94, 112, 154, 126, 174, 130, 62, 122, 34, 132],
      b: [176, 94, 154, 99, 94, 106, 154, 126, 174, 130, 62, 120, 34, 132]
    },
    lr: {
      eq: "mat", face: 1,
      a: [42, 122, 62, 124, 110, 126, 78, 128, 96, 130, 148, 126, 184, 124],
      b: [42, 122, 62, 124, 110, 124, 78, 128, 96, 130, 112, 92, 112, 60]
    },
    crunch: {
      eq: "mat", face: 1,
      a: [46, 120, 66, 124, 112, 126, 56, 112, 46, 114, 144, 102, 156, 132],
      b: [74, 92, 86, 104, 112, 126, 76, 86, 70, 88, 144, 102, 156, 132]
    },
    twist: {
      eq: "mat", face: 1,
      a: [84, 62, 90, 78, 106, 112, 106, 92, 126, 88, 140, 98, 166, 112],
      b: [84, 62, 90, 78, 106, 112, 94, 96, 102, 104, 140, 98, 166, 112]
    },
    jump: {
      eq: "none", face: 1,
      a: [110, 38, 108, 54, 98, 86, 96, 72, 110, 80, 122, 106, 110, 132],
      b: [110, 16, 110, 34, 110, 68, 122, 22, 124, 6, 110, 96, 110, 118]
    },
    mtn: {
      eq: "mat", face: 1,
      a: [172, 82, 152, 92, 94, 106, 152, 112, 154, 132, 64, 118, 34, 132],
      b: [172, 82, 152, 92, 94, 106, 152, 112, 154, 132, 124, 104, 116, 130],
      aOpt: { k2: [120, 106], f2: [112, 130] },
      bOpt: { k2: [64, 118], f2: [34, 132] }
    },
    stretch: {
      eq: "mat", face: 1,
      a: [110, 26, 110, 44, 110, 78, 114, 24, 114, 8, 110, 106, 110, 132],
      b: [132, 74, 122, 68, 92, 80, 122, 94, 118, 124, 96, 106, 96, 132]
    }
  };

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpPt(p1, p2, t) {
    return [lerp(p1[0], p2[0], t), lerp(p1[1], p2[1], t)];
  }

  function unitPerp(p1, p2) {
    var dx = p2[0] - p1[0];
    var dy = p2[1] - p1[1];
    var len = Math.hypot(dx, dy) || 1;
    return [-dy / len, dx / len];
  }

  function limbPath(p1, p2, r1, r2, bulge) {
    var u = unitPerp(p1, p2);
    var nx = u[0], ny = u[1];
    var mid = [(p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5];
    var rm = (r1 + r2) * 0.5 + (bulge || 0);
    var a1 = [p1[0] + nx * r1, p1[1] + ny * r1];
    var a2 = [p2[0] + nx * r2, p2[1] + ny * r2];
    var b2 = [p2[0] - nx * r2, p2[1] - ny * r2];
    var b1 = [p1[0] - nx * r1, p1[1] - ny * r1];
    var m1 = [mid[0] + nx * rm, mid[1] + ny * rm];
    var m2 = [mid[0] - nx * rm, mid[1] - ny * rm];
    return (
      "M" + a1[0].toFixed(1) + " " + a1[1].toFixed(1) +
      " Q" + m1[0].toFixed(1) + " " + m1[1].toFixed(1) + " " + a2[0].toFixed(1) + " " + a2[1].toFixed(1) +
      " A" + r2.toFixed(1) + " " + r2.toFixed(1) + " 0 0 1 " + b2[0].toFixed(1) + " " + b2[1].toFixed(1) +
      " Q" + m2[0].toFixed(1) + " " + m2[1].toFixed(1) + " " + b1[0].toFixed(1) + " " + b1[1].toFixed(1) +
      " A" + r1.toFixed(1) + " " + r1.toFixed(1) + " 0 0 1 " + a1[0].toFixed(1) + " " + a1[1].toFixed(1) + " Z"
    );
  }

  function renderEquipment(eqType, W, F, S) {
    var s = "";
    if (eqType === "mat") {
      s += '<rect x="18" y="131" width="184" height="5" rx="2.5" fill="#231215" stroke="#591c22" stroke-width="1"/>';
    } else if (eqType === "step") {
      s += '<rect x="86" y="124" width="48" height="10" rx="2" fill="#231417" stroke="#591c22"/>';
    } else if (eqType === "benchbar" || eqType === "benchdb") {
      s += '<rect x="50" y="96" width="84" height="8" rx="3.5" fill="#1e1316" stroke="#4d191f"/>';
      s += '<rect x="64" y="104" width="6" height="30" fill="#2e1b20"/>';
      s += '<rect x="116" y="104" width="6" height="30" fill="#2e1b20"/>';
      s += '<rect x="56" y="130" width="22" height="4" rx="2" fill="#3a2026"/>';
      s += '<rect x="108" y="130" width="22" height="4" rx="2" fill="#3a2026"/>';
      if (eqType === "benchbar") s += '<rect x="66" y="42" width="5" height="92" fill="#2a191e" opacity="0.7"/>';
    } else if (eqType === "wristbench") {
      s += '<rect x="74" y="94" width="42" height="8" rx="3" fill="#1e1316" stroke="#4d191f"/>';
      s += '<rect x="92" y="102" width="6" height="32" fill="#2e1b20"/>';
    } else if (eqType === "dipbar") {
      s += '<rect x="74" y="84" width="36" height="5" rx="2.5" fill="url(#metalGrad)"/>';
      s += '<rect x="88" y="89" width="5" height="45" fill="#2e1b20"/>';
      s += '<rect x="76" y="130" width="28" height="4" rx="2" fill="#3a2026"/>';
    } else if (eqType === "pullbar") {
      s += '<rect x="68" y="14" width="84" height="5" rx="2.5" fill="url(#metalGrad)"/>';
      s += '<rect x="72" y="14" width="4" height="120" fill="#2e1b20" opacity="0.6"/>';
      s += '<rect x="144" y="14" width="4" height="120" fill="#2e1b20" opacity="0.6"/>';
    } else if (eqType === "cable") {
      s += '<rect x="174" y="20" width="14" height="114" rx="2" fill="#1c1114" stroke="#4d191f"/>';
      s += '<rect x="177" y="48" width="8" height="46" rx="1" fill="#3b1d24"/>';
      s += '<line x1="176" y1="62" x2="' + W[0].toFixed(1) + '" y2="' + W[1].toFixed(1) + '" stroke="#cfd5e0" stroke-width="1.6" stroke-dasharray="3 1"/>';
      s += '<rect x="84" y="94" width="44" height="7" rx="3" fill="#1e1316" stroke="#4d191f"/>';
      s += '<rect x="102" y="101" width="6" height="33" fill="#2e1b20"/>';
    } else if (eqType === "machine") {
      s += '<rect x="78" y="48" width="9" height="48" rx="4" fill="#1e1316" stroke="#4d191f"/>';
      s += '<rect x="82" y="94" width="38" height="8" rx="3" fill="#1e1316" stroke="#4d191f"/>';
      s += '<rect x="98" y="102" width="6" height="32" fill="#2e1b20"/>';
      s += '<line x1="' + S[0].toFixed(1) + '" y1="' + (S[1] - 4).toFixed(1) + '" x2="' + W[0].toFixed(1) + '" y2="' + W[1].toFixed(1) + '" stroke="#788296" stroke-width="4" stroke-linecap="round"/>';
    } else if (eqType === "band") {
      s += '<line x1="' + F[0].toFixed(1) + '" y1="' + F[1].toFixed(1) + '" x2="' + W[0].toFixed(1) + '" y2="' + W[1].toFixed(1) + '" stroke="#e0222b" stroke-width="2.4" stroke-linecap="round"/>';
    }
    return s;
  }

  function renderHeldWeight(eqType, W, W2, t) {
    if (eqType === "bar" || eqType === "benchbar" || eqType === "wristbench") {
      return (
        '<g>' +
        '<circle cx="' + W[0].toFixed(1) + '" cy="' + W[1].toFixed(1) + '" r="10.5" fill="#181216" stroke="#e0222b" stroke-width="2.2"/>' +
        '<circle cx="' + W[0].toFixed(1) + '" cy="' + W[1].toFixed(1) + '" r="3.5" fill="url(#metalGrad)"/>' +
        '</g>'
      );
    }
    if (eqType === "db" || eqType === "benchdb") {
      var s = '<g>';
      [W, W2].forEach(function (p) {
        if (!p) return;
        s += '<rect x="' + (p[0] - 6).toFixed(1) + '" y="' + (p[1] - 4).toFixed(1) + '" width="12" height="8" rx="2" fill="#181216" stroke="#9ca6b8" stroke-width="1.4"/>';
        s += '<rect x="' + (p[0] - 2).toFixed(1) + '" y="' + (p[1] - 2).toFixed(1) + '" width="4" height="4" fill="#e0222b"/>';
      });
      return s + '</g>';
    }
    if (eqType === "plate") {
      var spinY = t > 0.25 && t < 0.85 ? -10 * Math.sin(t * Math.PI) : 0;
      return '<circle cx="' + W[0].toFixed(1) + '" cy="' + (W[1] + spinY).toFixed(1) + '" r="8.5" fill="#181216" stroke="#e0222b" stroke-width="2"/><circle cx="' + W[0].toFixed(1) + '" cy="' + (W[1] + spinY).toFixed(1) + '" r="2.2" fill="#9ca6b8"/>';
    }
    if (eqType === "kb") {
      var bellY = t > 0.65 ? W[1] - 9 : W[1] + 9;
      return '<circle cx="' + W[0].toFixed(1) + '" cy="' + bellY.toFixed(1) + '" r="6.5" fill="#181216" stroke="#e0222b" stroke-width="1.8"/>';
    }
    if (eqType === "pvc") {
      var ang = -20 + 40 * t;
      return '<g transform="rotate(' + ang.toFixed(1) + ' ' + W[0].toFixed(1) + ' ' + W[1].toFixed(1) + ')"><rect x="' + (W[0] - 2).toFixed(1) + '" y="' + (W[1] - 22).toFixed(1) + '" width="4" height="44" rx="2" fill="#cfd5e0" stroke="#e0222b" stroke-width="0.7"/></g>';
    }
    return "";
  }

  function renderHumanFrame(poseName, t, tg) {
    var def = POSES[poseName] || POSES.push;
    var a = def.a, b = def.b;

    function getPt(idx, optA, optB, key) {
      var p1 = optA && optA[key] ? optA[key] : [a[idx], a[idx + 1]];
      var p2 = optB && optB[key] ? optB[key] : [b[idx], b[idx + 1]];
      return lerpPt(p1, p2, t);
    }

    var H = getPt(0), S = getPt(2), Hp = getPt(4);
    var E = getPt(6), W = getPt(8), K = getPt(10), F = getPt(12);

    var hasE2 = (def.aOpt && def.aOpt.e2) || (def.bOpt && def.bOpt.e2);
    var hasK2 = (def.aOpt && def.aOpt.k2) || (def.bOpt && def.bOpt.k2);
    var E2 = hasE2 ? getPt(6, def.aOpt, def.bOpt, "e2") : [E[0] - 4, E[1] - 2];
    var W2 = hasE2 ? getPt(8, def.aOpt, def.bOpt, "w2") : [W[0] - 5, W[1] - 2];
    var K2 = hasK2 ? getPt(10, def.aOpt, def.bOpt, "k2") : [K[0] - 5, K[1] - 2];
    var F2 = hasK2 ? getPt(12, def.aOpt, def.bOpt, "f2") : [F[0] - 6, F[1]];

    var faceDir = def.face || 1;
    var midTorso = lerpPt(S, Hp, 0.52);

    // Muscle target glow point
    var glowPt = null;
    if (tg === "c") glowPt = lerpPt(S, Hp, 0.28);
    else if (tg === "b") glowPt = lerpPt(S, Hp, 0.35);
    else if (tg === "tr") glowPt = lerpPt(H, S, 0.72);
    else if (tg === "h") glowPt = lerpPt(S, Hp, 0.68);
    else if (tg === "s") glowPt = S;
    else if (tg === "a" || tg === "t") glowPt = lerpPt(S, E, 0.55);
    else if (tg === "f") glowPt = lerpPt(E, W, 0.52);
    else if (tg === "q" || tg === "hm" || tg === "ad" || tg === "ab") glowPt = lerpPt(Hp, K, 0.52);
    else if (tg === "g") glowPt = Hp;
    else if (tg === "cv") glowPt = lerpPt(K, F, 0.45);
    else if (tg === "x") glowPt = midTorso;

    var svg = "";

    // Studio dark-red spotlight & floor
    svg += '<ellipse cx="110" cy="134" rx="70" ry="6" fill="#050304" opacity="0.72"/>';
    svg += '<line x1="10" y1="134" x2="210" y2="134" stroke="#4a161b" stroke-width="2" stroke-linecap="round"/>';

    svg += renderEquipment(def.eq, W, F, S);

    // Far-side limbs for 3D depth
    svg += '<g opacity="0.55">';
    svg += '<path d="' + limbPath(Hp, K2, 6.2, 4.6, 1.2) + '" fill="#1d1417"/>';
    svg += '<path d="' + limbPath(K2, F2, 4.4, 3.0, 0.9) + '" fill="#9e6d53"/>';
    svg += '<ellipse cx="' + (F2[0] + faceDir * 4).toFixed(1) + '" cy="' + F2[1].toFixed(1) + '" rx="6" ry="3" fill="#140c0f"/>';
    svg += '<path d="' + limbPath(S, E2, 4.4, 3.4, 0.8) + '" fill="#b57d60"/>';
    svg += '<path d="' + limbPath(E2, W2, 3.3, 2.4, 0.7) + '" fill="#a67054"/>';
    svg += '</g>';

    // Neck & athletic dark-red compression kit
    svg += '<path d="' + limbPath(H, S, 3.4, 4.2, 0) + '" fill="url(#skinGrad)"/>';
    svg += '<path d="' + limbPath(S, midTorso, 9.6, 7.6, 1.5) + '" fill="url(#shirtGrad)" stroke="#472026" stroke-width="0.8"/>';
    svg += '<path d="' + limbPath(midTorso, Hp, 7.6, 8.2, 0.4) + '" fill="url(#shortGrad)" stroke="#9e141c" stroke-width="0.6"/>';

    // Near-side leg + athletic sneaker
    svg += '<path d="' + limbPath(Hp, K, 7.0, 4.9, 1.5) + '" fill="url(#shortGrad)" stroke="#240b0e" stroke-width="0.6"/>';
    svg += '<path d="' + limbPath(K, F, 4.7, 3.1, 1.3) + '" fill="url(#skinGrad)"/>';
    svg += '<path d="M' + (F[0] - 4).toFixed(1) + ' ' + (F[1] - 2).toFixed(1) +
      ' L' + (F[0] + faceDir * 9).toFixed(1) + ' ' + (F[1] + 1).toFixed(1) +
      ' L' + (F[0] + faceDir * 9).toFixed(1) + ' ' + (F[1] + 3.5).toFixed(1) +
      ' L' + (F[0] - 4).toFixed(1) + ' ' + (F[1] + 3.5).toFixed(1) + ' Z" fill="#f4eeee" stroke="#e0222b" stroke-width="0.9"/>';

    // Near-side arm
    svg += '<circle cx="' + S[0].toFixed(1) + '" cy="' + S[1].toFixed(1) + '" r="6.2" fill="url(#shirtGrad)" stroke="#4e232a" stroke-width="0.8"/>';
    svg += '<path d="' + limbPath(S, E, 4.8, 3.7, 1.1) + '" fill="url(#skinGrad)"/>';
    svg += '<path d="' + limbPath(E, W, 3.6, 2.5, 0.9) + '" fill="url(#skinGrad)"/>';
    svg += '<circle cx="' + W[0].toFixed(1) + '" cy="' + W[1].toFixed(1) + '" r="3.2" fill="#e2ab89" stroke="#8b5a3c" stroke-width="0.6"/>';

    if (glowPt) {
      svg += '<circle cx="' + glowPt[0].toFixed(1) + '" cy="' + glowPt[1].toFixed(1) + '" r="16" fill="url(#muscleGlow)" opacity="' + (0.45 + 0.45 * t).toFixed(2) + '"/>';
    }

    // Head + hair
    svg += '<ellipse cx="' + H[0].toFixed(1) + '" cy="' + H[1].toFixed(1) + '" rx="7.2" ry="8.0" fill="url(#skinGrad)" stroke="#a36c4e" stroke-width="0.6"/>';
    svg += '<path d="M' + (H[0] - faceDir * 7).toFixed(1) + ' ' + (H[1] - 1).toFixed(1) +
      ' A7.5 8 0 0 ' + (faceDir > 0 ? "1" : "0") + ' ' + (H[0] + faceDir * 6.2).toFixed(1) + ' ' + (H[1] - 4.2).toFixed(1) +
      ' Q' + H[0].toFixed(1) + ' ' + (H[1] - 9).toFixed(1) + ' ' + (H[0] - faceDir * 7).toFixed(1) + ' ' + (H[1] - 1).toFixed(1) + ' Z" fill="#171214"/>';

    svg += renderHeldWeight(def.eq, W, hasE2 ? W2 : null, t);
    return svg;
  }

  // Dark-red anatomical mini map (matching all 15 muscle codes)
  function renderAnatomyMini(tg, view, active) {
    var on = active ? "#e0222b" : "#3b2327";
    var base = "#2f2125";
    var all = tg === "x";
    function fill(codes) {
      var match = active && (all || codes.indexOf(tg) > -1);
      return match ? ' fill="#e0222b" stroke="#ff6b72" stroke-width="1.3"' : ' fill="' + base + '"';
    }
    var s = '<svg viewBox="0 0 60 88" aria-hidden="true">' +
      '<circle cx="30" cy="8" r="5.5" fill="#54383e"/>' +
      '<path d="M24 14 L36 14 L39 19 L21 19 Z"' + fill(["tr"]) + '/>' +
      '<ellipse cx="14" cy="22" rx="5.5" ry="4.5"' + fill(["s"]) + '/>' +
      '<ellipse cx="46" cy="22" rx="5.5" ry="4.5"' + fill(["s"]) + '/>';

    if (view === "back") {
      s += '<path d="M18 19 L42 19 L36 44 L24 44 Z"' + fill(["b"]) + '/>';
      s += '<ellipse cx="25" cy="48" rx="6" ry="5"' + fill(["g"]) + '/>';
      s += '<ellipse cx="35" cy="48" rx="6" ry="5"' + fill(["g"]) + '/>';
      s += '<rect x="7" y="25" width="5.5" height="11" rx="2.5"' + fill(["t"]) + '/>';
      s += '<rect x="47.5" y="25" width="5.5" height="11" rx="2.5"' + fill(["t"]) + '/>';
      s += '<rect x="6.5" y="37" width="5" height="11" rx="2.5"' + fill(["f"]) + '/>';
      s += '<rect x="48.5" y="37" width="5" height="11" rx="2.5"' + fill(["f"]) + '/>';
      s += '<rect x="20.5" y="54" width="8" height="15" rx="3"' + fill(["hm"]) + '/>';
      s += '<rect x="31.5" y="54" width="8" height="15" rx="3"' + fill(["hm"]) + '/>';
      s += '<rect x="21.5" y="70" width="6.5" height="14" rx="3"' + fill(["cv"]) + '/>';
      s += '<rect x="32" y="70" width="6.5" height="14" rx="3"' + fill(["cv"]) + '/>';
    } else {
      s += '<ellipse cx="24" cy="25" rx="5.5" ry="4.8"' + fill(["c"]) + '/>';
      s += '<ellipse cx="36" cy="25" rx="5.5" ry="4.8"' + fill(["c"]) + '/>';
      s += '<rect x="24" y="32" width="12" height="15" rx="3"' + fill(["h"]) + '/>';
      s += '<rect x="7" y="25" width="5.5" height="11" rx="2.5"' + fill(["a"]) + '/>';
      s += '<rect x="47.5" y="25" width="5.5" height="11" rx="2.5"' + fill(["a"]) + '/>';
      s += '<rect x="6.5" y="37" width="5" height="11" rx="2.5"' + fill(["f"]) + '/>';
      s += '<rect x="48.5" y="37" width="5" height="11" rx="2.5"' + fill(["f"]) + '/>';
      // Quads, Adductors, Abductors
      s += '<rect x="20" y="51" width="8" height="17" rx="3"' + fill(["q"]) + '/>';
      s += '<rect x="32" y="51" width="8" height="17" rx="3"' + fill(["q"]) + '/>';
      s += '<rect x="27" y="52" width="6" height="12" rx="2"' + fill(["ad"]) + '/>';
      s += '<rect x="18" y="48" width="4" height="10" rx="2"' + fill(["ab"]) + '/>';
      s += '<rect x="38" y="48" width="4" height="10" rx="2"' + fill(["ab"]) + '/>';
      s += '<rect x="21.5" y="70" width="6.5" height="14" rx="3"' + fill(["cv"]) + '/>';
      s += '<rect x="32" y="70" width="6.5" height="14" rx="3"' + fill(["cv"]) + '/>';
    }
    return s + '</svg>';
  }

  function renderAnatomyStrip(tg) {
    var backCodes = ["b", "tr", "t", "hm", "g", "cv"];
    var isBack = backCodes.indexOf(tg) > -1;
    return (
      '<div class="' + (!isBack ? "on" : "") + '">' + renderAnatomyMini(tg, "front", !isBack) + "</div>" +
      '<div class="' + (isBack ? "on" : "") + '">' + renderAnatomyMini(tg, "back", isBack) + "</div>"
    );
  }

  // Full Interactive Front + Back Dark-Red Anatomical Model for the Library Hub!
  function renderInteractiveAnatomy(activeGroupId) {
    function cls(groupId) {
      return "anat-zone" + (activeGroupId === groupId ? " active" : "");
    }
    function zone(groupId, shapeSvg) {
      return '<g class="' + cls(groupId) + '" data-lib-grp="' + groupId + '" tabindex="0" role="button" aria-label="Open ' + groupId + ' library"><title>' + groupId + "</title>" + shapeSvg + "</g>";
    }

    var front =
      '<div class="anat-panel">' +
        '<span class="anat-caption">FRONT ANATOMY (CLICK MUSCLE)</span>' +
        '<svg viewBox="0 0 180 300" class="anat-svg">' +
          '<circle cx="90" cy="24" r="16" fill="#2c191d" stroke="#5c2026" stroke-width="1.5"/>' +
          '<path d="M78 39 L102 39 L108 52 L72 52 Z" fill="#241317"/>' +
          zone("Trapezius", '<path d="M62 50 L78 40 L84 52 L56 60 Z"/><path d="M118 50 L102 40 L96 52 L124 60 Z"/>') +
          zone("Shoulders", '<ellipse cx="47" cy="68" rx="14" ry="13"/><ellipse cx="133" cy="68" rx="14" ry="13"/>') +
          zone("Chest", '<path d="M58 60 Q74 56 88 64 L88 92 Q68 94 56 82 Z"/><path d="M122 60 Q106 56 92 64 L92 92 Q112 94 124 82 Z"/>') +
          zone("Biceps", '<ellipse cx="38" cy="100" rx="9" ry="18"/><ellipse cx="142" cy="100" rx="9" ry="18"/>') +
          zone("Forearms", '<path d="M27 120 L42 120 L38 158 L24 156 Z"/><path d="M138 120 L153 120 L156 156 L142 158 Z"/>') +
          zone("Abs & Core", '<rect x="72" y="96" width="16" height="14" rx="3"/><rect x="92" y="96" width="16" height="14" rx="3"/><rect x="72" y="113" width="16" height="14" rx="3"/><rect x="92" y="113" width="16" height="14" rx="3"/><rect x="74" y="130" width="14" height="15" rx="3"/><rect x="92" y="130" width="14" height="15" rx="3"/>') +
          zone("Abductors", '<path d="M54 142 L68 148 L66 178 L52 170 Z"/><path d="M126 142 L112 148 L114 178 L128 170 Z"/>') +
          zone("Adductors", '<path d="M78 158 L89 158 L87 204 L76 196 Z"/><path d="M91 158 L102 158 L104 196 L93 204 Z"/>') +
          zone("Quads", '<path d="M56 164 L77 162 L79 224 L59 220 Z"/><path d="M103 162 L124 164 L121 220 L101 224 Z"/>') +
          zone("Calves", '<ellipse cx="66" cy="252" rx="9" ry="22"/><ellipse cx="114" cy="252" rx="9" ry="22"/>') +
        "</svg>" +
      "</div>";

    var back =
      '<div class="anat-panel">' +
        '<span class="anat-caption">BACK ANATOMY (CLICK MUSCLE)</span>' +
        '<svg viewBox="0 0 180 300" class="anat-svg">' +
          '<circle cx="90" cy="24" r="16" fill="#2c191d" stroke="#5c2026" stroke-width="1.5"/>' +
          zone("Trapezius", '<path d="M74 40 L106 40 L122 60 L90 92 L58 60 Z"/>') +
          zone("Shoulders", '<ellipse cx="47" cy="68" rx="14" ry="13"/><ellipse cx="133" cy="68" rx="14" ry="13"/>') +
          zone("Back", '<path d="M54 74 L86 92 L84 134 L62 126 Z"/><path d="M126 74 L94 92 L96 134 L118 126 Z"/>') +
          zone("Triceps", '<ellipse cx="38" cy="100" rx="9.5" ry="18"/><ellipse cx="142" cy="100" rx="9.5" ry="18"/>') +
          zone("Forearms", '<path d="M27 120 L42 120 L38 158 L24 156 Z"/><path d="M138 120 L153 120 L156 156 L142 158 Z"/>') +
          zone("Glutes", '<ellipse cx="73" cy="154" rx="16" ry="18"/><ellipse cx="107" cy="154" rx="16" ry="18"/>') +
          zone("Hamstrings", '<path d="M58 174 L82 174 L80 226 L60 224 Z"/><path d="M98 174 L122 174 L120 224 L100 226 Z"/>') +
          zone("Calves", '<ellipse cx="68" cy="252" rx="10" ry="23"/><ellipse cx="112" cy="252" rx="10" ry="23"/>') +
        "</svg>" +
      "</div>";

    return front + back;
  }

  var thumbTimer = 0;
  function startThumbLoop() {
    if (thumbTimer) return;
    var start = performance.now();
    function tick(now) {
      var elapsed = (now - start) / 1000;
      var phase = 0.5 - 0.5 * Math.cos(elapsed * 2.1);
      var svgs = document.querySelectorAll("svg.human-thumb[data-pose]");
      for (var i = 0; i < svgs.length; i++) {
        var el = svgs[i];
        var rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.bottom < -60 || rect.top > window.innerHeight + 60) continue;
        el.innerHTML = renderHumanFrame(el.dataset.pose, phase, el.dataset.tg || "c");
      }
      thumbTimer = setTimeout(function () {
        requestAnimationFrame(tick);
      }, 45);
    }
    requestAnimationFrame(tick);
  }

  window.XLACK_ANIM = {
    renderFrame: renderHumanFrame,
    renderThumbMarkup: function (pose, tg) {
      return '<svg class="human-thumb" viewBox="0 0 220 150" data-pose="' + pose + '" data-tg="' + tg + '" role="img" aria-label="Animated human form">' +
        renderHumanFrame(pose, 0.35, tg) +
        "</svg>";
    },
    renderAnatomyMini: renderAnatomyMini,
    renderAnatomyStrip: renderAnatomyStrip,
    renderInteractiveAnatomy: renderInteractiveAnatomy,
    startThumbLoop: startThumbLoop
  };
})();
