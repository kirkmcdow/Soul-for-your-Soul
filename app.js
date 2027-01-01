/* kingdom-groove-app-build:84 */
(() => {
  const C = window.MUSIC_CONFIG;
  const Offline = window.SPIRIT_PRAYERS_OFFLINE;
  const hasOffline = (p) => Offline?.supports(p?.id);
  const $ = (s) => document.querySelector(s);
  const view = $("#view");
  const CACHE_MS = (C.cacheMinutes ?? 60) * 60e3;
  const SORTS = { newest: "Newest", oldest: "Oldest", az: "A–Z", za: "Z–A", list: "Playlist order" };

  const state = {
    sort: (() => { try { const key = localStorage.getItem("sort"); return Object.hasOwn(SORTS,key) ? key : "newest"; } catch { return "newest"; } })(),
    q: "",
    songs: [],     // songs in the open view
    shown: [],     // after search + sort
    queue: [],
    qi: -1,
    player: null,
    playerReady: false,
    apiReady: false,
    errors: 0,
  };

  // ── Config ────────────────────────────────────────────────
  const idFrom = (v) => {
    const s = String(v || "").trim();
    const m = s.match(/[?&]list=([\w-]+)/);
    return m ? m[1] : s;
  };
  const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-");
  // No API key → "simple" mode: playlist buttons that play each playlist whole.
  // Add ?demo to the URL to preview search/sort with sample songs.
  const simple = !C.apiKey;
  const demo = simple && /[?&]demo\b/.test(location.search);
  const buttonsOnly = simple && !demo;

  const sections = C.sections
    .map((s) => ({
      ...s,
      playlists: s.playlists
        .map((p) => ({ ...p, id: idFrom(p.url || p.id), section: s.heading, slug: slug(`${s.heading} ${p.name}`) }))
        .filter((p) => p.id || demo),
    }))
    .filter((s) => s.playlists.length);
  const playlists = sections.flatMap((s) => s.playlists);
  const bySlug = Object.fromEntries(playlists.flatMap(p => p.legacySlug ? [[p.slug, p], [p.legacySlug, p]] : [[p.slug, p]]));

  // Exact, verified existing lyric videos. Source IDs remain the audio/save identity.
  // Watch IDs identify only the public video; never use them as IndexedDB keys.
  const WTP_PLAYLIST = "PLktQ9F8zYxocLFaR0SrOe5H6CTsBELmn3";
  const remasterBySource = {"7WNcg7vTbAA":["bjX8HjVfmZI","My Heart Is Full"],"locEeYWaxrs":["aQm4soXKTcE","Five Levels"],"ZMEyVfXMayw":["lOdOP0d-cS8","Interruption"],"CnF4iKMnWWA":["Aund5dpDWqY","The Tao"],"c1iZXGdyLCk":["rMqyV3lQDcw","Remembered"],"EKkdzBk-yiw":["1Bmk6HVHQKE","Fall On Your Sword"],"vRPO_Ajw-bY":["xGf0DwSt2lI","Arrogance"],"mKRBEEmguao":["Ilxa1nG_KUY","Responsibility"],"V6r-zyEbzdg":["wSArhX8cVcQ","Sacred Yes"],"6ndLZkkmsws":["4mSGdW1AOhI","Faster"],"8jy_qKehljY":["C9VUWyno5L8","New Day"],"Ospp4OjXr1Y":["bj7B-7IAMIA","Sing Their Names"],"0ZFpmJJifrg":["lnjBBrndCOw","One World"],"Nli1Gcs1ZHE":["RgMvyJ_FArA","Footprints"],"vrSeMYhOV8c":["DZAAKHohhjk","Chains Off"],"XtWYNDxCmWI":["MR5RThakDVA","Certainty"],"5iKLiihZSmM":["cMSqGElqRtE","How Does It Get Any Better Than This"],"NkZYFjEmrGM":["3dVm4IgYVVE","Let It Shine"],"t235ad_u0eY":["qiPy1A7sgIQ","Legacy"],"G-EJUThvrGw":["e5FG7sVerRA","The Round Table"],"D9KFsGz_Rjs":["ytrQvNmt39Q","Warrior's Path"],"ZTuB3njh0HU":["Gu_IhllKNdE","I Was Wrong"],"0HYhFiQkODA":["uG_LSoNZ49w","Let It Burn"],"s1RLqnAKge0":["urMOvROJ-DM","Shook Up"],"K2j7ydUmpPc":["LBGkqgZiaf4","I Hear You"],"HLjN7-LrUUA":["eJ_Tg7Wyzsc","Walk Humbly"],"whbDPP9C0_0":["6QLmeFZXZdc","Beliefs"],"8O2kXHrsfrk":["Hpzil7GWdAE","The Wolf"],"d97q4Jli2yA":["BLiCb3CfRg8","Simplicity"],"1aA6LlIEwNs":["2UG-pavapIc","All Things"],"i-JRErLm4fE":["FGdvjWJRRN8","City on a Hill"],"G2f-xFIVTJE":["PjLdXN-sATk","Brand New Me"],"pdbRiZLYz5w":["FQuhj8tzRV4","River of Grace"],"booaWzME7cA":["l9lCDtf5Guk","Stand Free"],"SeQK1QeKUlk":["2LBRx4afs5U","Sacred"],"XIkwc8eHXtM":["OJF6QAX7cg8","Failure"],"K8rjPrYD3J8":["bAr5isdb7U4","Good Works"],"uXIGiiQ8VRE":["Jh68rqzHApQ","Centered"],"J8rxl3Oh4-o":["1NDOo1f9v5o","Sovereignty"],"pfENXVPAXLk":["IG5n5x38fjs","Respect"],"B-BO3qJVnCg":["wDVb2M7Vvc0","Trauma"],"ltgXrt_BR0c":["-hUyRx2aq1Y","Wisdom"],"iZH7ED43zbA":["ajVUWQsBgKE","Divine Channel"],"A3rCrhSDZk0":["zFW48yRKE0g","Completion"],"kxLVrlEbxNM":["AIw0hAmZFCQ","Transformation"],"aScmrqoyPa8":["UVD_UaljvBY","Lighthouse"],"G6PL-tD2sCo":["kRA1_0YfT5A","Judgment"],"1gWWOoJcz5g":["0Cf2kvgmVb4","Forgiveness"],"QfStPDCYSdM":["5g7Vr_K-rO0","Purpose and surrender"],"3ZeEDVZfOfw":["Tw_0DBp11gA","Receive"],"4o_w3Py4TOM":["_deFZ5slS_A","Happy to be here"],"kNKGcXdx04g":["vaF21vvxjR8","Energy"],"Mu62l6emE94":["Xvld85QKMGg","Domestication"],"grFXEuagYqc":["j6g-BGkCgZc","Vision"],"UVS8VjFw6TI":["atJxbNYjXHc","Dream Stealers"],"zqt2KT1UUvg":["glSMQ9y4ocQ","Winning Strategies"],"oMfgSshazQQ":["fqxhMIF2VFw","Mess to Message"],"KH54ST6ek8s":["-liR0Uj1FsQ","Magic versus Miracles"],"7c8IUlG1Y24":["mzmBu3yWa28","You know them by their Fruit"],"210Aw-6qjXQ":["hObGf2ocqQ8","Your Mind is Your Garden"],"_O7q4b1Zefc":["msxxRgbX40w","Out Slow The Darkness"],"b4hLDK2dOBM":["3SABh0UXIgA","A Team"],"ce4PP-kUvos":["oL0ZZ-C0ZA4","Touch the Sky"],"oMtCfV0i384":["HIWJ9oWahQU","From the Darkness to the light"],"d_43vaTQHnU":["0cjjLpO1R1A","Service"],"EyUk-D_Iv3o":["rOOpWTCnAng","Vulnerable"],"0mT1vgCj1V0":["kt0o39TD_h4","Good Man to God Man"],"BS4Ix5Eahf8":["xon2S_OOQnk","The Freedom Creed"],"lQ0GlS4atbI":["0mZn3oXpMlM","Stone & Spirit"],"YgRaWGOT9dE":["r2TS3h8rN4I","Sacred Fire"],"PkqucMF2J1U":["m1S0GfnjKQg","Forgive the Mirror"],"9cpkBETfEDM":["_r7Ys3u1mfM","The Observer"],"SIxld9X-AFM":["AMEe8LBX0qU","Time"],"vZ3353C4YV4":["su8LBgFRIGA","The Leap"],"LzY-rHzX8fE":["aeEwoWiR9Ts","The Cave Is Burning"],"bO8Igge1Cgg":["40NT9a_dkj4","Moment of Truth"],"pfVWOoOs9J8":["06CD_b6OqUM","As They Are"],"6BkQlHVpf4k":["W1onG3Ot_CY","Kindness"],"UDWWvtaHJBc":["4VoeC_VMdjM","I Know"],"PklZpVQSyO4":["5BlG9vcVNE8","Drift"],"H8Za8sL65oM":["D0HLWOuT4_E","Don’t Give Me the Crown"],"DAyZFUJWAuc":["a0cEk_XnaE0","The Lie That Saved Me"],"CvbDjnrDwwI":["_SHApbIMWrI","Willing"],"6GOdPyjNy_o":["-2xDy3yK5VI","Question"],"XcCpW-b6ieo":["lT87U0f4k3g","The Pleaser"],"mA9_fONAaj4":["piJcdWbC7j8","Self Sabotage"],"i6mHD9SM1uM":["3JG6dwWh4hg","Intimacy"],"tUzJ54Hymkc":["ylYTkVdUHgs","What the Funk"],"QrakNtDAyU8":["ybUU891jVHs","The Elders"],"ryvUHsR9ybI":["16hR2IJNyZ8","Two Wolves"],"tnchaWAxCyU":["E6jlJ8EuuR0","Hero's Journey"],"ppUtG2gphiw":["RpKBmLIUdbM","Soul Friends"],"1pQ_Nt2zG48":["IT1eumIYOJk","Everything I Need"],"eukVDD50w8c":["VY4xoge-2tc","At the Source"],"KbOLE29WxZY":["n5NXd1Xwd7o","Dust in the Machine"],"MvMR8q3x5SE":["L8geaOC-mic","One and Many"],"XYL8e_slK3A":["YN0Yw8hnHNQ","The Will to Love"],"neT9q9WtlhI":["BVLNudkuCZQ","The Unmoved Mover"],"pBCAlUvs6wI":["IAobg1LzUCM","I Think, Therefore I Am Not"],"zjUL68j2ANw":["wLpM1qQB-x8","Parts of Me"],"iz3dv8eh_yM":["cWeRdgVZKBg","Projection"],"eaQCuwsv3Jk":["OQ8YNRAM5QE","The Inner Critic"],"yKPOGwmfcq8":["5SipaTTF7co","Attachment"],"NLarcFuHi24":["L1SqNoy_GUI","The Real Ones"],"JhOB9BGxvbo":["4V3yaQYz8LA","Wake Up!"],"0UxdPFC4jms":["kJLNQZcgLxE","The Difference"],"EXL0Hu8dvJk":["lj4mcrfDAGQ","Drop The Mask"],"RYTpVeqQuS8":["IZRRtka9MEc","Freedom"],"D8eYKql7Eco":["x4PydhYzA4g","Crazy"],"oQMR5ABQVUo":["wayAYXLP8Qs","Peace"],"bX_kiUC6iK0":["8Ld1l-0APi0","Dance"],"B5zVLWvLM_4":["_YZR0Uyat_c","The Trigger Man"],"OkaFTxeLDIk":["EsK9BJxU86A","From Dust, We Dance"],"jVss6DV5lMo":["N8uuk6i8A9Q","What Is Earthwaking"],"quo9ESOcir0":["a9D0siBQC40","Guard My Heart"],"UiD17uhAhRg":["5mkAvV5owfg","The Surgeon"],"PqlmtQ7y7wU":["RIqVQrAF7l0","The Nurse"],"XQncIV0rLY0":["MRwlXArSmX0","Assisting"],"R8dm1BAW760":["FaojapHCbzU","Congruency"],"nF2kzCn9Imo":["Z_Vr3HXojuI","Integrity Game"],"miUb9D05JIE":["j1WVcoXYL5k","From Not For"],"JjxZe-2a6xY":["45xDMAAY_5E","Leadership"],"t013NzfwhXg":["oqEFwXE2TPs","Always There"],"FpKFvYr84qU":["2WXL4KPyU9E","Group Listening"],"sTyaFHPIpeo":["ihd3zuXQnwk","Love in Disguise"],"fshxDTJ4w3Q":["VC-ISmsctwE","Reality"],"uiZ1lxSEbMQ":["2DS2GlfRXt8","Network Of Conversations"],"74TRR5TUxMY":["84--OYnub7I","Caring Enough Not To Care"],"pHM7BFyaHOA":["zihx7LZvnLQ","Character vs Reputation"],"9Chq9XPUvJo":["KMuYM0HdfD4","Borrowed, Not Owned"],"48_gl6xyQuw":["ZHQjZiBxpQs","Only Time Could Teach"],"IsG3cOMbuFo":["RvzeAqDB0h4","Humble and Ready"],"rUvXs4a9XBo":["SCOc-qRRysY","Stop Talking"],"qQiy01ezpLA":["g8pK03DZnzs","Fulfill It Then Stop"],"7o6XWaXdvf8":["9VYl8vBhrkY","Look Where It’s Pointing"],"sQoUakqMp2s":["MGDEl2CXu2s","The Three You’s"],"CDiM3WDtajs":["RDSBTAOfKHE","Union"],"AJl9mkUhB1E":["Gpjt2as8i5w","Conscious Listening"],"BXtLPfo3Gs4":["2v2x604GWoU","Second Swing"],"4qfFxVCjqD8":["9jp35ds-DVs","Hear More"],"baMKYDgQrxg":["EOpWB8fxcFk","The Listening In The Room"],"hgPxvWPlpQI":["g78KJuQa1l8","Courage"],"71GAL0G0h2k":["bUdCkpQi6OE","What Am I Going To Use It For"],"HGaiNvwKSzA":["PykNIKkvAGM","The Triad"],"rn2Slh63V_o":["Gdm40FKK8ZY","Standards Vs Values"],"E8ayh2YflOc":["Xy0eaudiWmI","Seeing the Greatness"],"kaElB-RiWcc":["PQRPYA_S3e4","Listening and Speaking From Love"],"6N65Yre0yxY":["gBZZ_mr0WdI","Authenticity"],"4VDKN10Fihc":["dU4wlpZ-x7U","They Call It Lazy"],"MI5aaawbT1c":["_yfaJnYSRuI","The Warrior's Promise"],"LLe2iQePjMg":["BuEyWkazijs","Calcification"],"ntz30XmvUKw":["5hDXURyudMo","I Swear"],"oqQnQjPPKzs":["S8zr5e7Kyj0","Right Here, Right Now"],"CNffVgx1-w8":["gSvSuW4Mq1s","Inspiration"],"UCEQoQg3Nuc":["ppBKhoV8lUI","Integrity"],"4Bf44h4p3Ao":["tezW1JvVvmY","Mind Mapping"],"F4BNwMOOUxU":["JMr3VWrJv5c","Fun and Play"],"8OhLhx_Ya8w":["oR-WKC24nZM","Shine It Anyway"],"dY4Xmte2Rss":["Yv_RPpMiTXw","Clarity"],"Jf5nlQr3FgE":["KxMUO-AGoXA","Judged Anyway"],"JAO9XtzRZU8":["lZnCVWCCbkQ","Know When to Stop"],"B8DXR8KVzlk":["sQ-DZtib5PA","Dumb Enough to Learn"],"1rOAN5-UzdA":["GsbsvcJGV9E","Game of Perspective"],"zu-oLiC6HlI":["szOITrNBb_8","Choose Wisely"],"yYduXEI0BKM":["_71URzUwQUY","Explain"],"GgRlnqcDtR0":["oF6LYF1nN_c","Ocean in a Drop"],"fD73yeygpUU":["9HbX6-BVxdQ","Greatness"],"CNtZ7IDhOoY":["9vVLPfbu-GI","Free to Be Disliked"],"0p-iO45OiOs":["rV2bwLZ0a00","Avoiding Life"],"QjSctw5gzuM":["wOL1kpSckCw","Unknown Friends"],"YbpiVHNntP0":["MpAXNtxD6K8","Slow Burn"],"s8awYyeS5L0":["9dPjLvAtpJM","The Wound"],"ieTWud01ysM":["GgvLPyJsi1I","The Price of Freedom"],"zfADKBVQMDY":["vwaSa8bwafM","Welcome"],"ntGy4Vu2BnA":["mTHJPveUGVg","Didn’t Know It Was Gold"],"61wObInzGy4":["YKwErttbWaQ","Wrong Audience"],"WCB_nbtuwv8":["F9qMqByLp2U","Too Free to Fear"],"DmK7qAM03LE":["Lxmj5LbRP1g","Proof of Life"],"C1fvOYvXVDk":["LV7u9Z2gZPI","Lose My Taste"],"D-I3XqwO6IM":["89B_wdcomzA","I’m Not the One"],"RZThqF9SsG4":["OJ2e7SUCrmw","The Generous Hand"],"wBHE2pgFP-A":["nxhdI3TOAl4","Rebellion"],"jUfYp2jne8w":["IlOKUuJNjm8","Becoming"],"fM9EBUrEBBA":["gG9795XSj-U","The Cost"],"6LrNUGHGWyo":["-RdvKU1IyMw","Stop Performing"],"uSlkS2vUHlA":["03-6pYUpako","Embodiment"],"GnYhE0rD3oc":["3QYMiCoQ7vU","Kill the Buddha"],"84QpfieYnvM":["snDOZjGJGwA","Distinguished"],"Hy6S6qS75-k":["I9K_g210DHE","Your Vibe, Your Tribe"],"4YATUbXYSjY":["rERvTxBwPAc","Four Agreements"],"Pbil_GJGZ20":["uz38YoAcing","Acknowledgement"],"myAADUC27is":["EM143NjfnkU","Apology"],"hqULBtEh3kg":["UwmLTQ7C_N4","The Ego"],"A1yCR1x1onw":["jg_LeJ2UwjU","Why to Live"],"ByKBTFIe8qI":["CzRlgHt86iA","I Go First"],"26QFrxu5vTA":["Ay6yw-ZZmKw","Light Up the Dark"],"sIXstoQjYIo":["pmKzYqFJWno","Perfect"],"ffuq_a0SWtc":["kw72z54dYjg","We Did It"],"QE4djqIJh3o":["NrtyfVKkby4","Celebrate"],"kV5gLBzyENU":["0N9CKk9Z4GM","The Villain"],"XYfzMah-XVg":["kV-yW24IODQ","The Hero"],"HJqJY4oxkuY":["odPH7yMmmFA","The Victim"],"lTjf1FLSqJE":["sYe7ZTliXBE","Tree of Knowledge"],"GXPVhkkaDAE":["GXPVhkkaDAE","Waiting"],"V30moGM-EqI":["V30moGM-EqI","Clue by Four"],"d_biDvmCU64":["d_biDvmCU64","Truth"],"LNoqkbTrnuY":["LNoqkbTrnuY","Do It Anyway"],"OBDebTEHRKw":["OBDebTEHRKw","Shame"],"_NvCC1KGheA":["_NvCC1KGheA","Fool Me Once"],"92u1kW43_8I":["92u1kW43_8I","The Hidden Battle"],"0AHjJfVoMBM":["0AHjJfVoMBM","Quitter"],"Grzw0fwqGYw":["Grzw0fwqGYw","Transformation for Evil"],"cN7aDljtM2o":["cN7aDljtM2o","Accountability"],"QQJ8kRGbfec":["8Tip4NHEb9A","I Am"],"Lnt1NI2Oi2Q":["P5uE7Tp4keU","Faith"],"5oGsR8Qrp9s":["dIbImvo9ulw","Devils Wear Decency"],"cAQ_AnVQ6RY":["dakY5IwSJOM","Stranger’s Prayer"],"exhQsTl9h0I":["VU4lcs2nTrI","Beyond Belief"],"4AL2MaRqvLs":["aLXcfqXvAEk","Million Lights"],"_6meaWfIS-k":["BTPhivBAXsU","Forward in Faith"],"y7zWCqfcyt8":["GiAt1o7FOMM","The Gift of This Moment"],"hKUEZjm5df8":["crtyH9vy71s","Make a Joyful Noise"],"qbulrbggrw0":["EQ2B6w2maUE","Speak With an Intention to Be Heard"],"-VK7bqQf6Ps":["ZFYsqNO7dQ0","Through The Floor"],"5kEw-Dzo8u8":["M_XCPq0Qvro","Sacred Moment"],"Y5sx3XlnE0k":["abo21jkECGE","Hijacked"],"34ZF6IZXCrI":["4gEnkz5qNEs","Coachable"],"wX4IFVxCe5g":["lzY6ckFPxXk","The Word and the World"]};
  const wtpAliases = {"t70rLhw8ziI":"b4lhti49bx8","bjX8HjVfmZI":"7WNcg7vTbAA","aQm4soXKTcE":"locEeYWaxrs","lOdOP0d-cS8":"ZMEyVfXMayw","rMqyV3lQDcw":"c1iZXGdyLCk","DZAAKHohhjk":"vrSeMYhOV8c","MR5RThakDVA":"XtWYNDxCmWI","cMSqGElqRtE":"5iKLiihZSmM","3dVm4IgYVVE":"NkZYFjEmrGM","qiPy1A7sgIQ":"t235ad_u0eY","e5FG7sVerRA":"G-EJUThvrGw","ytrQvNmt39Q":"D9KFsGz_Rjs","Gu_IhllKNdE":"ZTuB3njh0HU","uG_LSoNZ49w":"0HYhFiQkODA","FQuhj8tzRV4":"pdbRiZLYz5w","l9lCDtf5Guk":"booaWzME7cA","2LBRx4afs5U":"SeQK1QeKUlk","OJF6QAX7cg8":"XIkwc8eHXtM","bAr5isdb7U4":"K8rjPrYD3J8","Jh68rqzHApQ":"uXIGiiQ8VRE","1NDOo1f9v5o":"J8rxl3Oh4-o","IG5n5x38fjs":"pfENXVPAXLk","wDVb2M7Vvc0":"B-BO3qJVnCg","-hUyRx2aq1Y":"ltgXrt_BR0c","ajVUWQsBgKE":"iZH7ED43zbA","zFW48yRKE0g":"A3rCrhSDZk0","UVD_UaljvBY":"aScmrqoyPa8","kRA1_0YfT5A":"G6PL-tD2sCo","0Cf2kvgmVb4":"1gWWOoJcz5g","vaF21vvxjR8":"kNKGcXdx04g","Xvld85QKMGg":"Mu62l6emE94","j6g-BGkCgZc":"grFXEuagYqc","atJxbNYjXHc":"UVS8VjFw6TI","glSMQ9y4ocQ":"zqt2KT1UUvg","0cjjLpO1R1A":"d_43vaTQHnU","rOOpWTCnAng":"EyUk-D_Iv3o","kt0o39TD_h4":"0mT1vgCj1V0","RpKBmLIUdbM":"ppUtG2gphiw","RvzeAqDB0h4":"IsG3cOMbuFo","SCOc-qRRysY":"rUvXs4a9XBo","g8pK03DZnzs":"qQiy01ezpLA","9VYl8vBhrkY":"7o6XWaXdvf8","MGDEl2CXu2s":"sQoUakqMp2s","RDSBTAOfKHE":"CDiM3WDtajs","Gpjt2as8i5w":"AJl9mkUhB1E","2v2x604GWoU":"BXtLPfo3Gs4","9jp35ds-DVs":"4qfFxVCjqD8","EOpWB8fxcFk":"baMKYDgQrxg","g78KJuQa1l8":"hgPxvWPlpQI","bUdCkpQi6OE":"71GAL0G0h2k","PykNIKkvAGM":"HGaiNvwKSzA","Gdm40FKK8ZY":"rn2Slh63V_o","Xy0eaudiWmI":"E8ayh2YflOc","PQRPYA_S3e4":"kaElB-RiWcc","gBZZ_mr0WdI":"6N65Yre0yxY","BuEyWkazijs":"LLe2iQePjMg","5hDXURyudMo":"ntz30XmvUKw","9geqw5DGOkk":"zuOVjxAmnLg","mgDbRa5i_j8":"GXPVhkkaDAE","c225w8yL_t4":"V30moGM-EqI","lyYMlkFPlSY":"d_biDvmCU64","sHxngM8N6rU":"LNoqkbTrnuY","SNhXuEDE_t8":"OBDebTEHRKw","Q-5g0PDOYEE":"_NvCC1KGheA","lgEyftnjgXQ":"92u1kW43_8I","A4qSJrNT6Cg":"0AHjJfVoMBM","HzISKbKuKCE":"Grzw0fwqGYw","H3vtL3CKnjI":"cN7aDljtM2o","Aund5dpDWqY":"CnF4iKMnWWA","1Bmk6HVHQKE":"EKkdzBk-yiw","xGf0DwSt2lI":"vRPO_Ajw-bY","Ilxa1nG_KUY":"mKRBEEmguao","wSArhX8cVcQ":"V6r-zyEbzdg","4mSGdW1AOhI":"6ndLZkkmsws","C9VUWyno5L8":"8jy_qKehljY","bj7B-7IAMIA":"Ospp4OjXr1Y","lnjBBrndCOw":"0ZFpmJJifrg","RgMvyJ_FArA":"Nli1Gcs1ZHE","urMOvROJ-DM":"s1RLqnAKge0","LBGkqgZiaf4":"K2j7ydUmpPc","eJ_Tg7Wyzsc":"HLjN7-LrUUA","6QLmeFZXZdc":"whbDPP9C0_0","Hpzil7GWdAE":"8O2kXHrsfrk","BLiCb3CfRg8":"d97q4Jli2yA","2UG-pavapIc":"1aA6LlIEwNs","FGdvjWJRRN8":"i-JRErLm4fE","PjLdXN-sATk":"G2f-xFIVTJE","AIw0hAmZFCQ":"kxLVrlEbxNM","5g7Vr_K-rO0":"QfStPDCYSdM","Tw_0DBp11gA":"3ZeEDVZfOfw","_deFZ5slS_A":"4o_w3Py4TOM","fqxhMIF2VFw":"oMfgSshazQQ","-liR0Uj1FsQ":"KH54ST6ek8s","mzmBu3yWa28":"7c8IUlG1Y24","hObGf2ocqQ8":"210Aw-6qjXQ","msxxRgbX40w":"_O7q4b1Zefc","3SABh0UXIgA":"b4hLDK2dOBM","oL0ZZ-C0ZA4":"ce4PP-kUvos","HIWJ9oWahQU":"oMtCfV0i384","xon2S_OOQnk":"BS4Ix5Eahf8","0mZn3oXpMlM":"lQ0GlS4atbI","r2TS3h8rN4I":"YgRaWGOT9dE","m1S0GfnjKQg":"PkqucMF2J1U","_r7Ys3u1mfM":"9cpkBETfEDM","AMEe8LBX0qU":"SIxld9X-AFM","su8LBgFRIGA":"vZ3353C4YV4","aeEwoWiR9Ts":"LzY-rHzX8fE","40NT9a_dkj4":"bO8Igge1Cgg","06CD_b6OqUM":"pfVWOoOs9J8","W1onG3Ot_CY":"6BkQlHVpf4k","4VoeC_VMdjM":"UDWWvtaHJBc","5BlG9vcVNE8":"PklZpVQSyO4","D0HLWOuT4_E":"H8Za8sL65oM","a0cEk_XnaE0":"DAyZFUJWAuc","_SHApbIMWrI":"CvbDjnrDwwI","-2xDy3yK5VI":"6GOdPyjNy_o","lT87U0f4k3g":"XcCpW-b6ieo","piJcdWbC7j8":"mA9_fONAaj4","3JG6dwWh4hg":"i6mHD9SM1uM","ylYTkVdUHgs":"tUzJ54Hymkc","ybUU891jVHs":"QrakNtDAyU8","16hR2IJNyZ8":"ryvUHsR9ybI","E6jlJ8EuuR0":"tnchaWAxCyU","IT1eumIYOJk":"1pQ_Nt2zG48","VY4xoge-2tc":"eukVDD50w8c","n5NXd1Xwd7o":"KbOLE29WxZY","L8geaOC-mic":"MvMR8q3x5SE","YN0Yw8hnHNQ":"XYL8e_slK3A","BVLNudkuCZQ":"neT9q9WtlhI","IAobg1LzUCM":"pBCAlUvs6wI","wLpM1qQB-x8":"zjUL68j2ANw","cWeRdgVZKBg":"iz3dv8eh_yM","OQ8YNRAM5QE":"eaQCuwsv3Jk","5SipaTTF7co":"yKPOGwmfcq8","L1SqNoy_GUI":"NLarcFuHi24","4V3yaQYz8LA":"JhOB9BGxvbo","kJLNQZcgLxE":"0UxdPFC4jms","lj4mcrfDAGQ":"EXL0Hu8dvJk","IZRRtka9MEc":"RYTpVeqQuS8","x4PydhYzA4g":"D8eYKql7Eco","wayAYXLP8Qs":"oQMR5ABQVUo","8Ld1l-0APi0":"bX_kiUC6iK0","_YZR0Uyat_c":"B5zVLWvLM_4","EsK9BJxU86A":"OkaFTxeLDIk","N8uuk6i8A9Q":"jVss6DV5lMo","a9D0siBQC40":"quo9ESOcir0","5mkAvV5owfg":"UiD17uhAhRg","RIqVQrAF7l0":"PqlmtQ7y7wU","MRwlXArSmX0":"XQncIV0rLY0","FaojapHCbzU":"R8dm1BAW760","Z_Vr3HXojuI":"nF2kzCn9Imo","j1WVcoXYL5k":"miUb9D05JIE","45xDMAAY_5E":"JjxZe-2a6xY","oqEFwXE2TPs":"t013NzfwhXg","2WXL4KPyU9E":"FpKFvYr84qU","ihd3zuXQnwk":"sTyaFHPIpeo","VC-ISmsctwE":"fshxDTJ4w3Q","2DS2GlfRXt8":"uiZ1lxSEbMQ","84--OYnub7I":"74TRR5TUxMY","zihx7LZvnLQ":"pHM7BFyaHOA","KMuYM0HdfD4":"9Chq9XPUvJo","ZHQjZiBxpQs":"48_gl6xyQuw","dU4wlpZ-x7U":"4VDKN10Fihc","_yfaJnYSRuI":"MI5aaawbT1c","S8zr5e7Kyj0":"oqQnQjPPKzs","gSvSuW4Mq1s":"CNffVgx1-w8","ppBKhoV8lUI":"UCEQoQg3Nuc","tezW1JvVvmY":"4Bf44h4p3Ao","JMr3VWrJv5c":"F4BNwMOOUxU","oR-WKC24nZM":"8OhLhx_Ya8w","Yv_RPpMiTXw":"dY4Xmte2Rss","KxMUO-AGoXA":"Jf5nlQr3FgE","lZnCVWCCbkQ":"JAO9XtzRZU8","sQ-DZtib5PA":"B8DXR8KVzlk","GsbsvcJGV9E":"1rOAN5-UzdA","szOITrNBb_8":"zu-oLiC6HlI","_71URzUwQUY":"yYduXEI0BKM","oF6LYF1nN_c":"GgRlnqcDtR0","9HbX6-BVxdQ":"fD73yeygpUU","9vVLPfbu-GI":"CNtZ7IDhOoY","rV2bwLZ0a00":"0p-iO45OiOs","wOL1kpSckCw":"QjSctw5gzuM","MpAXNtxD6K8":"YbpiVHNntP0","9dPjLvAtpJM":"s8awYyeS5L0","GgvLPyJsi1I":"ieTWud01ysM","vwaSa8bwafM":"zfADKBVQMDY","mTHJPveUGVg":"ntGy4Vu2BnA","YKwErttbWaQ":"61wObInzGy4","F9qMqByLp2U":"WCB_nbtuwv8","Lxmj5LbRP1g":"DmK7qAM03LE","LV7u9Z2gZPI":"C1fvOYvXVDk","89B_wdcomzA":"D-I3XqwO6IM","OJ2e7SUCrmw":"RZThqF9SsG4","nxhdI3TOAl4":"wBHE2pgFP-A","IlOKUuJNjm8":"jUfYp2jne8w","gG9795XSj-U":"fM9EBUrEBBA","-RdvKU1IyMw":"6LrNUGHGWyo","03-6pYUpako":"uSlkS2vUHlA","3QYMiCoQ7vU":"GnYhE0rD3oc","snDOZjGJGwA":"84QpfieYnvM","I9K_g210DHE":"Hy6S6qS75-k","rERvTxBwPAc":"4YATUbXYSjY","uz38YoAcing":"Pbil_GJGZ20","EM143NjfnkU":"myAADUC27is","UwmLTQ7C_N4":"hqULBtEh3kg","jg_LeJ2UwjU":"A1yCR1x1onw","CzRlgHt86iA":"ByKBTFIe8qI","Ay6yw-ZZmKw":"26QFrxu5vTA","pmKzYqFJWno":"sIXstoQjYIo","kw72z54dYjg":"ffuq_a0SWtc","NrtyfVKkby4":"QE4djqIJh3o","0N9CKk9Z4GM":"kV5gLBzyENU","kV-yW24IODQ":"XYfzMah-XVg","odPH7yMmmFA":"HJqJY4oxkuY","sYe7ZTliXBE":"lTjf1FLSqJE","8Tip4NHEb9A":"QQJ8kRGbfec","P5uE7Tp4keU":"Lnt1NI2Oi2Q","dIbImvo9ulw":"5oGsR8Qrp9s","dakY5IwSJOM":"cAQ_AnVQ6RY","VU4lcs2nTrI":"exhQsTl9h0I","aLXcfqXvAEk":"4AL2MaRqvLs","BTPhivBAXsU":"_6meaWfIS-k","GiAt1o7FOMM":"y7zWCqfcyt8","crtyH9vy71s":"hKUEZjm5df8","EQ2B6w2maUE":"qbulrbggrw0","ZFYsqNO7dQ0":"-VK7bqQf6Ps","M_XCPq0Qvro":"5kEw-Dzo8u8","abo21jkECGE":"Y5sx3XlnE0k","4gEnkz5qNEs":"34ZF6IZXCrI","lzY6ckFPxXk":"wX4IFVxCe5g"};
  const recordingId = id => Object.hasOwn(wtpAliases,id) ? wtpAliases[id] : id;
  const remasterFor = id => Object.hasOwn(remasterBySource,recordingId(id)) ? remasterBySource[recordingId(id)] : null;
  const streamId = song => song?.streamVideoId || song?.videoId;
  const thumbUrl = id => "https://i.ytimg.com/vi/"+id+"/mqdefault.jpg";
  function canonicalCover(cover) {
    const raw=cover.videoId, id=recordingId(raw), remaster=remasterFor(raw);
    if (id===raw && !remaster) return cover;
    const artId=remaster ? remaster[0] : raw;
    return {...cover,videoId:id,streamVideoId:artId,
      ...(remaster ? {watchVideoId:artId} : {}),
      ...(cover.autoArtwork ? {art:thumbUrl(artId),artVideoId:artId,fallbackArt:cover.fallbackArt || thumbUrl(raw)} : {})};
  }
  function canonicalCovers(covers) {
    const seen=new Set();
    return covers.map(canonicalCover).filter(c=>!seen.has(c.videoId)&&seen.add(c.videoId));
  }
  function playlistRows(index, playlistId) {
    const input=index?.[playlistId];
    if (!Array.isArray(input)) return null;
    if (playlistId!==WTP_PLAYLIST) return input;
    // Some originals are absent from the old static index, but their exact
    // remasters were independently verified in today's actual public playlist.
    const seen=new Set(input.map(row=>recordingId(row[0])));
    return [...input,...Object.entries(remasterBySource).filter(([id])=>!seen.has(id))
      .map(([id,[watch,title]])=>[id,title+" | What the Phunk (Official Lyric Video)"])];
  }
  function coverForRow(rawId,title,artist,knownArt) {
    const art=knownArt.get(recordingId(rawId)) || knownArt.get(rawId);
    return canonicalCover(art || {videoId:rawId,name:splitTitle(title).name,artist,autoArtwork:true,art:thumbUrl(rawId)});
  }

  // ── Helpers ───────────────────────────────────────────────
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const artLink = p => `<a class="playlist-art-link" data-art-playlist="${esc(p.id)}" href="#/cover-art/${p.slug}" aria-label="Cover art: ${esc(p.featured ? p.section : p.name)}"><span class="playlist-art-label">Cover art</span><span class="playlist-art-chevron" aria-hidden="true">›</span></a>`;
  const watchLink = (p,label="Watch music video ↗") => /^[A-Za-z0-9_-]{11}$/.test(p?.watchVideoId || "")
    ? `<a class="pill" data-watch-video href="https://www.youtube.com/watch?v=${esc(p.watchVideoId)}" target="_blank" rel="noopener" aria-label="Watch ${esc(p.name)} music video on YouTube">${esc(label)}</a>` : "";
  const offlineMenu=p=>hasOffline(p)?`<a class="pill playlist-download" href="#/${p.slug}" data-download-menu aria-label="${Offline.partial(p.id)?"Download available songs":"Download playlist"}: ${esc(p.section==="Prayers"?p.name:p.name==="All Songs"?p.section:p.name)}">${Offline.partial(p.id)?"Download available songs":"Download playlist"}</a><span class="tile-stats" data-offline-saved="${p.id}">Checking downloads…</span>`:"";
  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { month: "short", year: "numeric" }) : "");

  // "Song — Band — Official Audio" → name "Song", rest "Band · Official Audio"
  function splitTitle(t) {
    const parts = t.split(/\s+[—–|]\s+|\s+-\s+/);
    return { name: parts[0], rest: parts.slice(1).join(" · ") };
  }

  // Expand the whole player panel, not the iframe: controls stay underneath.
  const fullscreen = () => document.fullscreenElement || document.webkitFullscreenElement;
  const expanded = (el) => fullscreen() === el || el.classList.contains("theater");
  let screenOp = 0;
  function syncScreen() {
    document.querySelectorAll(".screen-toggle").forEach((btn) => {
      const open = expanded(btn.closest(".player-panel"));
      btn.textContent = open ? "Exit full screen" : "Full screen";
      btn.setAttribute("aria-pressed", String(open));
    });
    document.body.classList.toggle("theater-open", Boolean(document.querySelector(".player-panel.theater")));
    const appScreen = $("#home-fullscreen");
    if (appScreen) {
      const full = fullscreen() === document.documentElement;
      appScreen.setAttribute("aria-label", full ? "Exit full screen" : "Full screen");
      appScreen.title = full ? "Exit full screen" : "Full screen";
      appScreen.setAttribute("aria-pressed", String(full));
    }
  }
  function closeScreen(el) {
    ++screenOp;
    if (!el) return;
    el.classList.remove("theater");
    if (fullscreen() === el) {
      try { Promise.resolve((document.exitFullscreen || document.webkitExitFullscreen).call(document)).catch(() => {}); } catch {}
    }
    syncScreen();
  }
  async function goFull(el, { native = true } = {}) {
    if (!el || expanded(el)) return;
    if (fullscreen() === document.documentElement) {
      el.classList.add("theater");
      syncScreen();
      return;
    }
    if (fullscreen()) return;
    const op = ++screenOp;
    const request = el.requestFullscreen || el.webkitRequestFullscreen;
    // Native fullscreen must begin inside a user gesture. Iframe callbacks may
    // only expand the app's own layout; never request native fullscreen there.
    if (native && request && navigator.userActivation?.isActive !== false) {
      try { await request.call(el); syncScreen(); return; } catch {}
    }
    if (op !== screenOp || !el.isConnected) return;
    el.classList.add("theater");
    syncScreen();
  }
  function toggleScreen(el) { expanded(el) ? closeScreen(el) : goFull(el); }
  document.addEventListener("fullscreenchange", syncScreen);
  document.addEventListener("webkitfullscreenchange", syncScreen);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeScreen(document.querySelector(".player-panel.theater"));
  });

  // Keep the phone display awake only while visible music is actually playing.
  const onPhone = matchMedia("(pointer: coarse)").matches || /android|iphone|ipad|ipod/i.test(navigator.userAgent || "");
  let listening = false, screenLock = null, wakePending = false;
  const shouldStayAwake = () => onPhone && listening && document.visibilityState === "visible";
  async function syncWakeLock() {
    if (!shouldStayAwake()) {
      const old = screenLock;
      screenLock = null;
      if (old && !old.released) await old.release().catch(() => {});
      return;
    }
    if (!navigator.wakeLock || wakePending || (screenLock && !screenLock.released)) return;
    wakePending = true;
    try {
      const lock = await navigator.wakeLock.request("screen");
      if (!shouldStayAwake()) { await lock.release(); return; }
      screenLock = lock;
      lock.addEventListener("release", () => { if (screenLock === lock) screenLock = null; }, { once: true });
    } catch {
      // Browser or battery settings may disallow keeping the display awake.
    } finally { wakePending = false; }
  }
  function updateListening(value) {
    if (listening === value) return;
    listening = value;
    void syncWakeLock();
  }
  function playerWakeState(code) {
    if (code === YT.PlayerState.PLAYING) updateListening(true);
    else if (code !== YT.PlayerState.BUFFERING) updateListening(false);
  }
  document.addEventListener("visibilitychange", () => { void syncWakeLock(); });
  window.addEventListener("pagehide", () => updateListening(false));

  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 3500);
  }

  // ── Data ──────────────────────────────────────────────────
  const inflight = {};
  function load(p) {
    if (demo) return Promise.resolve(demoSongs(p));
    const key = "pl:" + p.id;
    try {
      const c = JSON.parse(localStorage.getItem(key));
      if (c && Date.now() - c.t < CACHE_MS) return Promise.resolve(c.items);
    } catch {}
    return (inflight[p.id] ||= fetchPlaylist(p.id).then((items) => {
      try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), items })); } catch {}
      delete inflight[p.id];
      return items;
    }, (e) => { delete inflight[p.id]; throw e; }));
  }

  async function fetchPlaylist(id) {
    const items = [];
    let page = "";
    do {
      const u = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
      u.search = new URLSearchParams({ part: "snippet,contentDetails", maxResults: 50, playlistId: id, key: C.apiKey, ...(page && { pageToken: page }) });
      const j = await (await fetch(u)).json();
      if (j.error) throw new Error(j.error.message);
      for (const it of j.items || []) {
        const s = it.snippet;
        if (!it.contentDetails.videoPublishedAt && /^(Private|Deleted) video$/.test(s.title)) continue;
        const th = s.thumbnails || {};
        items.push({
          videoId: it.contentDetails.videoId,
          title: s.title,
          date: it.contentDetails.videoPublishedAt || s.publishedAt,
          thumb: (th.medium || th.default || {}).url || "",
          pos: s.position,
        });
      }
      page = j.nextPageToken;
    } while (page);
    return items;
  }

  function demoSongs(p) {
    const words = ["Morning", "Grace", "River", "Light", "Groove", "Mercy", "Fire", "Home", "Rise", "Still", "Water", "Golden", "Shine", "Deep", "Free", "Love"];
    const seed = [...p.slug].reduce((a, c) => a + c.charCodeAt(0), 0);
    return Array.from({ length: 14 }, (_, i) => {
      const a = words[(seed + i * 7) % words.length], b = words[(seed + i * 3 + 5) % words.length];
      return {
        demo: true,
        videoId: `${p.slug}-${i}`,
        title: `${a} ${b} — ${p.section} — Official Audio`,
        date: new Date(2022, 0, 1 + ((seed * (i + 3)) % 1000)).toISOString(),
        thumb: "icon.jpg",
        pos: i,
      };
    });
  }

  // ── Router ────────────────────────────────────────────────
  function route({ autoplay = false } = {}) {
    closeScreen(view.querySelector(".player-panel"));
    state.releaseNetwork?.();
    state.releaseNetwork = null;
    state.onNetwork = null;
    Offline?.stop();
    if (state.playlistPlayer) { updateListening(false); state.playlistPlayer.destroy(); }
    state.playlistPlayer = null;
    state.onApi = null;
    let h = "";
    try { h = decodeURIComponent(location.hash.replace(/^#\/?/, "")); } catch { /* Use Home if a shortcut has an invalid hash. */ }
    const localPlaylist = bySlug[h]?.localCovers ? bySlug[h] : null;
    const primaryWtp = navigator.onLine && bySlug[h]?.id===WTP_PLAYLIST ? bySlug[h] : null;
    const artPlaylist = h.startsWith("cover-art/") ? bySlug[h.slice(10)] : (localPlaylist || primaryWtp);
    const newReleases = h === "new-releases";
    const searchTerm = h.startsWith("search/") ? h.slice(7) : null;
    const artRoute = searchTerm !== null || newReleases || h === "cover-art" || Boolean(artPlaylist);
    if (galleryActive && (!artRoute || galleryActive !== h)) {
      galleryPositions.set(galleryActive,window.scrollY);
      view.querySelector(".cover-viewer[open]")?.close();
    }
    galleryActive = artRoute ? h : "";
    document.body.classList.toggle("cover-gallery-open", artRoute);
    if (artRoute) return renderCoverGallery(artPlaylist, newReleases, {autoplay:Boolean((localPlaylist || primaryWtp) && autoplay), directList:Boolean(localPlaylist || primaryWtp),searchTerm});
    if (h === "all") return renderList(null);
    if (bySlug[h]) {
      const p = bySlug[h];
      if (hasOffline(p) && Offline && (buttonsOnly || !navigator.onLine)) return renderPlaylist(p, autoplay);
      return renderList(p, autoplay);
    }
    renderHome();
  }
  window.addEventListener("hashchange", route);
  for (const event of ["online","offline"]) window.addEventListener(event, () => {
    Offline?.refreshConnection();
    if (state.onNetwork?.(event)) return;
    const audio = view.querySelector("[data-off-audio]");
    if (audio && audio.getAttribute("src")) return;
    if (hasOffline(bySlug[location.hash.replace(/^#\/?/, "")])) route();
  });
  let jumpToDownloads=false;
  view.addEventListener("click", (e) => {
    if(e.target.closest("[data-watch-video]") && e.button===0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      if(!navigator.onLine) { e.preventDefault(); toast("Reconnect to watch the music video. Your saved audio is still available."); return; }
      yieldCoverPlayback();
      view.querySelector("[data-off-audio]")?.pause();
      try { state.player?.pauseVideo(); } catch {}
      try { state.playlistPlayer?.pauseVideo(); } catch {}
      return;
    }
    if(e.target.closest("[data-download-menu]")&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)jumpToDownloads=true;
    const galleryLink = e.target.closest(".playlist-art-link");
    if (galleryLink && e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      homeArtScroll = window.scrollY;
      history.pushState({ openedGalleryFromHome: true }, "", galleryLink.getAttribute("href"));
      route();
      return;
    }
    if (!buttonsOnly || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (!document.body.classList.contains("home")) return;
    const tile = e.target.closest("a.tile[href^='#/']");
    if (!tile) return;
    const target = tile.getAttribute("href");
    if (!bySlug[target.slice(2)]) return;
    e.preventDefault();
    history.pushState(null, "", target);
    route({ autoplay: true });
  });
  $("#back").onclick = () => {
    if (galleryActive) {
      if (history.state?.openedGalleryFromHome) history.back();
      else location.hash = "";
    } else if (state.cameFromHome) history.back();
    else location.hash = "";
  };

  function setHeader(title, back) {
    $("#title").textContent = title;
    document.body.classList.toggle("home", !back);
    $("#back").hidden = !back;
    document.title = title;
  }

  function playlistStats(p) {
    if (!Number.isInteger(p?.tracks)) return "";
    if (!Number.isFinite(p?.seconds)) return '<span class="tile-stats" id="stats-'+esc(p.slug)+'">'+p.tracks+' '+(p.tracks===1?'track':'tracks')+'</span>';
    const roundedMinutes = Math.round(p.seconds / 60);
    const hours = Math.floor(roundedMinutes / 60);
    const mins = roundedMinutes % 60;
    const runtime = hours ? `${hours} hr${mins ? ` ${mins} min` : ""}` : `${mins} min`;
    return `<span class="tile-stats" id="stats-${p.slug}">${p.tracks} ${p.tracks === 1 ? "track" : "tracks"} · ${runtime}</span>`;
  }

  // ── Home ──────────────────────────────────────────────────

  // A browser shortcut is enough; do not send visitors into an install flow.
  function setupHomeHelp() {
    const homeHelp = $("#home-help");
    if (!homeHelp) return;
    const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
    if (standalone) homeHelp.hidden = true;
    const help = $("#home-help-dialog");
    const link = new URL(location.pathname, location.origin).href;
    $("#home-link").value = link;
    const ua = navigator.userAgent || "";
    const preferred = /android/i.test(ua) ? "android"
      : /iphone|ipad|ipod/i.test(ua) || (/mac/i.test(ua) && navigator.maxTouchPoints > 1) ? "apple"
      : /mac/i.test(ua) ? "mac" : "windows";
    help.querySelector(`[data-home-guide="${preferred === "iphone" ? "apple" : preferred === "mac" || preferred === "windows" ? "desktop" : preferred}"]`)?.setAttribute("open", "");
    homeHelp.onclick = () => {
      const device = preferred === "apple" ? "iphone" : preferred;
      const direct = view.querySelector(`[data-shortcut-guide="${device}"]`);
      if (direct) { direct.click(); return; }
      if (typeof help.showModal === "function") help.showModal();
      else help.setAttribute("open", "");
    };
    $("#copy-home-link").onclick = async () => {
      try {
        await navigator.clipboard.writeText(link);
        $("#copy-home-status").textContent = "Link copied.";
      } catch {
        $("#home-link").focus();
        $("#home-link").select();
        $("#copy-home-status").textContent = "The link is selected. Choose Copy to save it.";
      }
    };
  }
  const releaseRemote = "https://raw.githubusercontent.com/kirkmcdow/Soul-for-your-Soul/release-feed/recent-releases.json";
  const releaseDay = 86400000;
  let releaseRequest, releaseRequestedAt = 0;
  const releaseCacheKey = "kingdom-groove-release-feed-v1";
  function parseReleaseFeed(data) {
    const checked = Date.parse(data?.checkedAt);
    if (!Array.isArray(data?.videos) || !Number.isFinite(checked)) return null;
    const seen = new Set();
    const songs = data.videos.filter(v => /^[\w-]{11}$/.test(v?.id) && Number.isFinite(Date.parse(v.date)) &&
      typeof v.title === "string" && Array.isArray(v.playlists) && !seen.has(v.id) && seen.add(v.id))
      .map(v => ({...v,videoId:v.id,thumb:"https://i.ytimg.com/vi/"+v.id+"/mqdefault.jpg"}))
      .sort((a,b) => Date.parse(b.date)-Date.parse(a.date));
    return {songs,checked,failed:data.failedPlaylists?.length || 0};
  }
  function cachedReleases() {
    try {
      const feed=parseReleaseFeed(JSON.parse(localStorage.getItem(releaseCacheKey)));
      if(feed)return {...feed,cached:true};
    } catch { /* Storage can be unavailable or evicted. */ }
    return null;
  }
  function releaseFetch() {
    if (releaseRequest && Date.now() - releaseRequestedAt < 5 * 60000) return releaseRequest;
    releaseRequestedAt = Date.now();
    releaseRequest = (async () => {
      const saved=cachedReleases();
      if (!navigator.onLine && saved) return saved;
      for (const url of navigator.onLine ? [releaseRemote, "./recent-releases.json"] : ["./recent-releases.json"]) {
        try {
          const response = await fetch(url, {cache:"no-store", signal:AbortSignal.timeout(6500)});
          if (!response.ok) continue;
          const data = await response.json();
          const feed = parseReleaseFeed(data);
          if (!feed) continue;
          if(saved && feed.checked < saved.checked) return saved;
          try { localStorage.setItem(releaseCacheKey, JSON.stringify(data)); } catch {}
          return feed;
        } catch {}
      }
      return saved;
    })();
    return releaseRequest;
  }
  function recentReleases(result, now = Date.now()) {
    return result.songs.filter(song => {
      const date = Date.parse(song.date);
      return date >= now - 30 * releaseDay && date <= now;
    });
  }
  function releaseCovers(data, curated) {
    const artwork = new Map(curated.map(cover => [cover.videoId,cover]));
    return canonicalCovers(recentReleases(data).map(song => artwork.get(recordingId(song.videoId)) || artwork.get(song.videoId) || {
      videoId:song.videoId,
      name:splitTitle(song.title).name,
      artist:song.playlists.map(id => playlists.find(p => p.id === id)?.section).find(Boolean) || "Kingdom Groove Music",
      autoArtwork:true,
      art:song.thumb
    }));
  }
  function refreshReleaseNote() {
    const note = $("#release-note");
    releaseFetch().then(result => {
      if (!note?.isConnected) return;
      if (!result) { note.textContent="Past 30 days · reconnect to check"; return; }
      const size=recentReleases(result).length;
      note.textContent = `${size} ${size===1?"release":"releases"} · past 30 days`;
    });
  }

  function renderHome() {
    state.cameFromHome = true;
    setHeader(C.title, false);
    const wtfOpen=(()=>{try{return localStorage.getItem("kingdom-groove-wtf-menu")==="open";}catch{return false;}})();
    const featuredArtist = sections.find(s=>s.heading==="Funk Pets")?.playlists.find(p=>p.featured);
    view.innerHTML = `
      ${demo ? `<p class="banner">Preview mode — showing sample songs. Add your API key and playlist links in <b>config.js</b>.</p>` : ""}
      <section class="welcome" aria-label="Welcome">
        <div class="welcome-copy">
          <p class="eyebrow">${esc(C.title)}</p>
          <p class="welcome-title">${esc(C.tagline)}</p>
        </div>
        <div class="record" aria-hidden="true"></div>
        <button class="pill home-menu" id="home-menu" type="button" aria-haspopup="dialog" aria-controls="home-menu-dialog" aria-label="Menu: help and settings">☰ Menu</button>
        <button class="pill home-fullscreen" id="home-fullscreen" type="button" aria-label="Full screen" title="Full screen" aria-pressed="false"><svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path class="expand-icon" d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/><path class="collapse-icon" d="M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5"/></svg></button>
      </section>
      <form class="search-row catalog-search" id="home-search" role="search" aria-label="Search all songs">
        <input id="hq" type="search" placeholder="Search all songs…" aria-label="Search all songs" autocomplete="off" enterkeyhint="search">
        <button class="pill primary" type="submit">Search</button>
      </form>
      ${featuredArtist ? `<section class="collection featured-artist" aria-label="Featured Artist: Funk Pets">
        <a class="featured-entry" href="#/${featuredArtist.slug}" aria-label="Play Funk Pets">
          <img src="funk-pets-cover.webp" alt="" width="160" height="90">
          <div><span class="featured-label">Featured Artist</span><span class="tile-name">Funk Pets</span><span class="tile-note">We Came to Play · ▶</span></div>
        </a><div class="playlist-actions">${watchLink(featuredArtist,"Watch video")}${offlineMenu(featuredArtist)}</div>
      </section>` : ""}
      <a class="tile release-entry" href="#/new-releases"><span class="tile-name">New Releases</span><span class="tile-note" id="release-note" aria-live="polite">Checking the past 30 days…</span></a>
      ${Offline && sections.some(s=>s.playlists.some(hasOffline)) ? `<section class="download-status-strip" aria-labelledby="home-download-title">
        <div class="save-remaining-copy">
          <h2 id="home-download-title">Saved Songs</h2>
          <p data-offline-summary role="status">Checking this device…</p>
        </div>
        <button class="pill save-remaining" type="button" data-save-remaining aria-label="Save all remaining songs" title="Save all remaining songs" disabled>Save</button>
        <p class="save-remaining-status" data-save-remaining-status aria-live="polite" hidden></p>
      </section>` : ""}

      ${sections.filter(s=>s.heading!=="Funk Pets").map((s) => {
        const library = s.playlists.find(p => p.featured);
        const lists = library ? s.playlists.filter(p => p.id !== library.id) : s.playlists;
        const categories=s.heading==="What the Funk" && lists.length>0;
        return `
        <section class="collection" aria-label="${esc(s.heading)}">
          ${library ? `<h2 class="collection-title"><a class="tile big" href="#/${library.slug}" aria-label="Play all: ${esc(s.heading)}" ${playlistStats(library) ? `aria-describedby="stats-${library.slug}"` : ""}>
            <span class="tile-name">${esc(s.heading)}</span>
            <span class="tile-note">▶ Play all${library.note ? ` · ${esc(library.note)}` : ""}</span>
            ${playlistStats(library)}
          </a></h2><div class="playlist-actions">${artLink(library)}${offlineMenu(library)}${watchLink(library)}</div>` : `<h2>${esc(s.heading)}</h2>`}
          ${s.intro ? `<p class="section-intro">${esc(s.intro)}</p>` : ""}
          ${categories?`<details id="wtf-category-menu" class="category-menu" ${wtfOpen?"open":""}><summary><span><strong>Explore What the Funk</strong><small>Discover ${lists.length} playlists · moods, styles &amp; more</small></span><span class="category-chevron" aria-hidden="true">›</span></summary>`:""}
          ${lists.length ? `<div class="grid">
            ${lists.map((p) => `
              <div class="playlist-card"><a class="tile" href="#/${p.slug}">
                <span class="tile-name">${esc(p.name)}</span>
                ${p.note ? `<span class="tile-note">${esc(p.note)}</span>` : ""}
                ${playlistStats(p)}
              </a><div class="playlist-actions">${artLink(p)}${offlineMenu(p)}</div></div>`).join("")}
          </div>` : ""}
          ${categories?"</details>":""}
        </section>`;
      }).join("")}
      ${buttonsOnly ? "" : `<a class="tile all" href="#/all"><span class="tile-name">All songs</span><span class="tile-note">Everything, searchable</span></a>`}
      <button class="pill home-menu-bottom" id="home-menu-bottom" type="button" aria-haspopup="dialog" aria-controls="home-menu-dialog" aria-label="End of music list. Open menu, help and settings"><span>☰ &nbsp; Menu</span><small>End of music list · Help &amp; settings</small></button>
      <dialog id="home-menu-dialog" aria-labelledby="home-menu-title">
        <div class="home-menu-heading"><h2 id="home-menu-title">Menu</h2><button class="pill" type="button" id="close-home-menu" aria-label="Close menu">Done</button></div>
      ${C.playlistStatsChecked ? `<p class="playlist-stats-date">Track counts checked ${esc(C.playlistStatsChecked)}. Play times are approximate; omitted when playlist count changed.</p>` : ""}
      <footer class="home-help" aria-labelledby="shortcut-section-title">
        <h2 id="shortcut-section-title">Save a shortcut</h2>
        <button type="button" class="pill" id="home-help" aria-haspopup="dialog">Add to Home Screen</button>
        <p>Save a shortcut for next time.</p>
        <nav class="shortcut-video-links" aria-label="Guides for saving a shortcut">
          <a href="?guide=android" data-shortcut-guide="android">Android phone: step-by-step guide</a>
          <a href="?guide=iphone" data-shortcut-guide="iphone">iPhone: step-by-step guide</a>
          <a href="?guide=windows" data-shortcut-guide="windows">Windows computer: step-by-step guide</a>
          <a href="?guide=mac" data-shortcut-guide="mac">Mac computer: step-by-step guide</a>
        </nav>
      </footer>
      <section class="listening-help" aria-labelledby="listening-help-title">
        <h2 id="listening-help-title">Listening help</h2>
        <h3>Music stopped when your screen went dark?</h3>
        <p>Wake your phone, return to this page, and tap <strong>Play</strong>. This player can try to keep your screen awake while music plays, but it can’t keep playing reliably once your phone locks.</p>
        <p>Want to listen with the screen off? While a song is playing, tap <strong>Open in YouTube</strong>. Use the YouTube app while signed in with YouTube Premium.</p>
        <p>Saved audio can play without internet. Playing with the screen off also depends on your phone and browser. If it stops when you lock your phone, use the YouTube app with Premium for screen-off listening.</p>
        <h3>How do I listen without internet?</h3>
        <p><strong>For other playlists, use YouTube Downloads.</strong> While you’re online, tap <strong>Open in YouTube</strong>, then tap <strong>Download</strong> in the YouTube app if that option is available. When you’re offline, open YouTube directly and go to <strong>Downloads</strong>. Kingdom Groove Music can’t see or play the copies saved inside YouTube.</p>
        <p><strong>Save music here when a playlist has a Download button.</strong> Open the playlist and tap <strong>Download playlist</strong> or <strong>Download available songs</strong>, depending on the playlist. Tap <strong>Download song</strong> to save just one track. Once it says <strong>Saved offline</strong>, you can reopen the same playlist in this browser, even without internet.</p>
        <p>These are audio copies, separate from YouTube Downloads. Rooted, Prayers, Narrow Road, and Funk Pets have full-playlist downloads. Selected tracks are also available from Soul for Your Soul and Sanctified.</p>
        <div data-off-device>
          <h3>Manage downloads</h3>
          <p>Free up space by removing all music saved by this app on this device. Your playlists and YouTube downloads won’t change.</p>
          <button class="pill" type="button" data-off-clear disabled>Remove all downloads</button>
          <div data-off-confirm role="group" aria-label="Confirm removal of all downloads" hidden>
            <p><strong>Remove all music downloads from this device?</strong> You can download the songs again when you’re online.</p>
            <button class="pill" type="button" data-off-cancel>Keep downloads</button>
            <button class="pill" type="button" data-off-clear-yes>Yes, remove all downloads</button>
          </div>
          <p data-off-device-status role="status" tabindex="-1"></p>
        </div>
        <a class="listening-help-link" href="https://support.google.com/youtube/answer/6308116">YouTube’s guide to screen-off listening and downloads</a>
      </section>
      </dialog>
      <dialog id="home-help-dialog" aria-labelledby="home-help-title">
        <h2 id="home-help-title">Keep the music a tap away</h2>
        <p>Save a shortcut. You don’t need to download anything.</p>
        <details data-home-guide="android">
          <summary>Android phone</summary>
          <ol>
            <li>If you came from a message, open this page in <strong>Chrome</strong> first.</li>
            <li>Tap the <strong>three dots ⋮</strong> at the top of Chrome.</li>
            <li>Tap <strong>Install app</strong> if Chrome offers it. Otherwise tap <strong>Add to Home screen</strong>, then follow the prompt.</li>
          </ol>
        </details>
        <details data-home-guide="apple">
          <summary>iPhone or iPad</summary>
          <ol>
            <li>Open this page in <strong>Safari</strong>.</li>
            <li>Tap <strong>Share</strong> (the square with an upward arrow). If you don’t see it, tap <strong>More ⋯</strong> first.</li>
            <li>Scroll to <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>. If you see <strong>Open as Web App</strong>, you can turn it off to keep opening in Safari.</li>
          </ol>
        </details>
        <details data-home-guide="desktop">
          <summary>Computer</summary>
          <p>To bookmark this page, press <strong>Ctrl + D</strong> on Windows or <strong>⌘ + D</strong> on a Mac.</p>
        </details>
        <details>
          <summary>Need to open it in another browser?</summary>
          <p>Copy this link and paste it into Chrome or Safari.</p>
          <input type="url" id="home-link" aria-label="Kingdom Groove Music link" readonly>
          <button type="button" class="pill" id="copy-home-link">Copy link</button>
          <p id="copy-home-status" role="status"></p>
        </details>
        <form method="dialog"><button class="pill primary" type="submit">Done</button></form>
      </dialog>
    `;
    const categoryMenu=$('#wtf-category-menu');
    if(categoryMenu) categoryMenu.addEventListener("toggle",()=>{try{localStorage.setItem("kingdom-groove-wtf-menu",categoryMenu.open?"open":"closed");}catch{}});
    Offline?.refreshBadge(view);
    Offline?.mountDevice(view.querySelector("[data-off-device]"));
    setupHomeHelp();
    const menu = $("#home-menu-dialog"), menuButton = $("#home-menu");
    const openMenu = () => { if (!menu.open) menu.showModal(); };
    menuButton.onclick = openMenu;
    $("#home-menu-bottom").onclick = openMenu;
    $("#close-home-menu").onclick = () => menu.close();
    // The step-by-step guide is a non-modal overlay, so close the menu first.
    menu.addEventListener("click", e => {
      if (e.target.closest("[data-shortcut-guide]") && e.button===0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) menu.close();
    });
    void paintPlaylistArtStrips();
    refreshReleaseNote();
    syncScreen();
    $("#home-fullscreen").onclick = async () => {
      const root = document.documentElement;
      try {
        if (fullscreen() === root) {
          const exitFull = document.exitFullscreen || document.webkitExitFullscreen;
          if (!exitFull) throw Error("unsupported");
          await exitFull.call(document);
        } else {
          const request = root.requestFullscreen || root.webkitRequestFullscreen;
          if (!request) throw Error("unsupported");
          await request.call(root);
        }
        syncScreen();
      } catch {
        toast("Your browser limits full screen here. The player still expands when you press Play.");
      }
    };
    $("#home-search").onsubmit = (e) => {
      e.preventDefault();
      state.q = $("#hq").value.trim();
      $("#hq").blur?.();
      window.scrollTo(0,0);
      if (buttonsOnly) location.hash = "#/search/" + encodeURIComponent(state.q);
      else location.hash = "#/all";
    };
    const y=homeArtScroll;
    homeArtScroll=0;
    window.scrollTo(0,y);
  }

  let galleryActive = "";
  let homeArtScroll = 0;
  const galleryPositions = new Map();
  let galleryRequest, playlistArtRequest;
  function loadPlaylistArt() {
    if (!playlistArtRequest) playlistArtRequest = fetch("./playlist-covers.json").then(response => {
      if (!response.ok) throw Error("Playlist cover index unavailable");
      return response.json();
    }).catch(error => { playlistArtRequest=null; throw error; });
    return playlistArtRequest;
  }
  const playerTransport = (key, attr, disabled = false) => {
    const labels={prev:"‹ Prev",play:"▶ Play",next:"Next ›",screen:"Full screen"};
    const spoken=key==="prev"?'aria-label="Previous song"':key==="next"?'aria-label="Next song"':'';
    return `<button type="button" ${attr} class="pill ${key==="play"?"primary":key==="screen"?"screen-toggle":""}" ${spoken} ${key==="screen"?'aria-pressed="false"':""} ${disabled?"disabled":""}>${labels[key]}</button>`;
  };
  let syncCoverTransport;
  function loadCoverArt() {
    if (!galleryRequest) galleryRequest = fetch("./cover-gallery.json").then(response => {
      if (!response.ok) throw Error("Cover art unavailable");
      return response.json();
    }).then(rows => {
      if (!Array.isArray(rows)) throw Error("Cover art unavailable");
      const seen = new Set();
      return rows.filter(row => /^[A-Za-z0-9_-]{11}$/.test(row?.videoId) &&
        typeof row.name === "string" && typeof row.artist === "string" &&
        row.art === "cover-gallery-" + row.videoId + ".webp" &&
        !seen.has(row.videoId) && seen.add(row.videoId));
    }).catch(error => { galleryRequest = null; throw error; });
    return galleryRequest;
  }
  let stripRequest;
  async function paintPlaylistArtStrips() {
    const links = [...view.querySelectorAll("[data-art-playlist]")];
    for (const link of links) {
      const cover = playlists.find(p => p.id === link.dataset.artPlaylist)?.localCovers?.[0];
      if (!cover) continue;
      const art=document.createElement("span");
      art.className="playlist-art-image";
      art.setAttribute("aria-hidden","true");
      art.style.backgroundImage=`url("${cover.art}")`;
      art.style.backgroundSize="cover";
      art.style.backgroundPosition="center";
      link.prepend(art);
    }
    try {
      if (!stripRequest) stripRequest = (async()=>{
        const file = await fetch("./playlist-art-strips.json");
        if (!file.ok) throw Error("Cover strips unavailable");
        const index = await file.json();
        const preview = new Image();
        preview.src = "./playlist-art-strips.webp";
        await preview.decode();
        return index;
      })().catch(error => {stripRequest=null;throw error;});
      const index=await stripRequest;
      const total=Object.keys(index).length;
      for (const link of links) {
        const entry=index[link.dataset.artPlaylist];
        if (!link.isConnected || !entry || !Number.isInteger(entry[0]) || entry[0]<0 || entry[0]>=total) continue;
        const art=document.createElement("span");
        art.className="playlist-art-image";
        art.setAttribute("aria-hidden","true");
        art.style.backgroundSize=`100% ${total*100}%`;
        art.style.backgroundPosition=`right ${total<2 ? 0 : entry[0]*100/(total-1)}%`;
        link.prepend(art);
      }
    } catch { /* The gallery link remains clear and usable offline. */ }
  }

  // Show a plain song name in search results: drop the artist, "Official
  // Audio" and lesson tags from upload titles. Display only; the full title
  // still counts for matching, and no song identity changes.
  function tidyTitle(title) {
    const start=title.split(/\s+[—–|]\s+|\s+-\s+/)[0];
    const artists="what\\s+the\\s+(?:phunk|funk)|rooted|soul\\s+for\\s+your\\s+soul|sanctified|narrow\\s+road|funk\\s+pets";
    let name=start.replace(new RegExp("\\s+by\\s+(?:"+artists+")\\b.*$","i"),"");
    for(let i=0;i<3;i++) name=name.replace(/[\s\])”"]+$/,"").replace(/\s*[([]?\s*official\s+(?:audio|lyric\s+video|music\s+video|video)\s*[)\]]?$/i,"");
    name=name.replace(/[\s\]”"]+$/,"").replace(/\s{2,}/g," ").trim();
    return name || start;
  }
  // Search the existing catalog, including local tracks, without a YouTube API key.
  function catalogMatches(term, index, curated) {
    const words=norm(term.trim()).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    if (!words.length) return [];
    const byId=new Map(), knownArt=new Map(curated.map(c=>[c.videoId,c]));
    const add=(cover, extra="")=>{
      cover=canonicalCover(cover);
      extra += " " + (remasterFor(cover.videoId)?.[1] || "");
      const previous=byId.get(cover.videoId);
      if(previous) { previous.terms += " " + extra; return; }
      byId.set(cover.videoId,{cover,terms:cover.name+" "+cover.artist+" "+extra});
    };
    for(const p of playlists) {
      for(const cover of p.localCovers||[]) add({...cover,watchVideoId:p.watchVideoId},p.section);
      const rows=playlistRows(index,p.id);
      if(!Array.isArray(rows)) continue;
      for(const row of rows) {
        if(!Array.isArray(row)||!/^[-\w]{11}$/.test(row[0])||typeof row[1]!=="string") continue;
        const [id,title]=row;
        add(coverForRow(id,tidyTitle(title),p.section,knownArt),p.section+" "+title);
      }
    }
    for(const cover of curated) add(cover);
    return [...byId.values()].filter(({terms})=>{
      const hay=norm(terms).replace(/[^\p{L}\p{N}]+/gu," ");
      return words.every(word=>hay.includes(word));
    }).map(x=>x.cover).sort((a,b)=>a.name.localeCompare(b.name)||a.artist.localeCompare(b.artist));
  }
  async function renderCoverGallery(playlist, newReleases = false, {autoplay=false, directList=false, searchTerm=null} = {}) {
    const routeKey=galleryActive;
    const name=playlist && (playlist.featured ? playlist.section : playlist.name);
    const local = playlist?.localCovers;
    const searching=searchTerm!==null;
    setHeader(searching?"Search results":directList ? name + " · All Tracks" : newReleases ? "New Releases" : name ? name + " · Cover Art" : "Cover Art Gallery", true);
    view.innerHTML = '<section class="cover-gallery" aria-label="Song artwork"><p class="cover-intro">Tap to play. Swipe to browse.</p><p class="cover-status" role="status">Opening the gallery…</p></section>';
    const gallery = view.querySelector(".cover-gallery");
    const status = gallery.querySelector(".cover-status");
    if(searching) {
      window.scrollTo(0,0);
      gallery.insertAdjacentHTML("afterbegin",`<form class="search-row catalog-search" id="catalog-search" role="search" aria-label="Search all songs"><input id="catalog-query" type="search" aria-label="Search all songs" value="${esc(searchTerm)}" placeholder="Search all songs…" autocomplete="off" enterkeyhint="search"><button class="pill primary" type="submit">Search</button></form>`);
      gallery.querySelector("#catalog-search").onsubmit=e=>{
        e.preventDefault();
        const input=gallery.querySelector("#catalog-query");
        const term=input.value.trim();
        input.blur?.();
        window.scrollTo(0,0);
        const hash="#/search/"+encodeURIComponent(term);
        if(location.hash===hash) route(); else location.hash=hash;
      };
      if(!searchTerm.trim()) {status.textContent="Enter a song title or artist to search."; return;}
      status.textContent="Searching the music catalog…";
    }
    try {
      const [curated, releaseData] = local ? [[],null] : await Promise.all([
        loadCoverArt().catch(error => { if (!playlist && !newReleases) throw error; return []; }),
        newReleases ? releaseFetch() : null
      ]);
      if (!gallery.isConnected || routeKey !== galleryActive) return;
      if (newReleases && !releaseData) { status.textContent = "Couldn’t check for new releases. Reconnect and try again."; return; }
      if (newReleases && (releaseData.cached || releaseData.failed || Date.now() - releaseData.checked > 4*3600000)) {
        const note = document.createElement("p");
        note.className = "playlist-stats-date";
        note.textContent = "The latest uploads may not be in this gallery yet.";
        gallery.insertBefore(note, status);
      }
      const ownArt = new Map(curated.map(x => [x.videoId,x]));
      const catalog=searching ? await loadPlaylistArt().catch(()=>null) : null;
      const rows = playlist && !local ? playlistRows(await loadPlaylistArt(),playlist.id) : null;
      if (playlist && !local && !Array.isArray(rows)) throw Error("Playlist unavailable");
      if(searching && !catalog) {
        status.textContent="The music catalog isn’t available right now. Open the app once online, then try again.";
        return;
      }
      const covers = searching ? catalogMatches(searchTerm,catalog,curated) : canonicalCovers(local || (newReleases ? releaseCovers(releaseData, curated) : playlist ? rows.filter(row => Array.isArray(row) && /^[a-zA-Z0-9_-]{11}$/.test(row[0]) && typeof row[1] === "string").map(([videoId,title]) => coverForRow(videoId,title,playlist.section,ownArt)) : curated.filter(cover => !cover.hideInLegacy)));
      if (!gallery.isConnected || routeKey !== galleryActive) return;
      if (!covers.length) { status.textContent = searching ? "No matching songs. Try a different title or artist." : newReleases ? "No releases in the past 30 days." : "No covers are available yet."; return; }
      const queue = covers.map(cover => ({videoId:cover.videoId,streamVideoId:cover.streamVideoId,watchVideoId:cover.watchVideoId,title:cover.name + " — " + cover.artist}));
      if(searching) {
        const intro=gallery.querySelector(".cover-intro");
        intro.classList?.add("search-result-count");
        intro.setAttribute?.("role","status");
        intro.textContent=covers.length+" matching "+(covers.length===1?"song":"songs")+" for “"+searchTerm+"” · Tap to play.";
      }
      status.remove();
      gallery.insertAdjacentHTML("beforeend", `<ul class="cover-tiles">${covers.map((cover, index) => `
        <li><button class="cover-song" data-cover-index="${index}" type="button" aria-label="Open cover and play ${esc(cover.name)} by ${esc(cover.artist)}">
          <img src="${esc(cover.art)}" ${cover.fallbackArt?`data-fallback-art="${esc(cover.fallbackArt)}"`:""} width="800" height="450" ${index > 1 ? 'loading="lazy"' : ''} decoding="async" alt="">
          ${searching?`<span class="catalog-result-name">${esc(cover.name)}<small>${esc(cover.artist)}</small></span>`:""}
        </button></li>`).join("")}</ul>`);
      for(const image of gallery.querySelectorAll("img[data-fallback-art]")){
        const fallback=()=>{if(image.src!==image.dataset.fallbackArt)image.src=image.dataset.fallbackArt;};
        image.addEventListener("error",fallback);
        if(image.complete && !image.naturalWidth)fallback();
      }
      const openCover = setupCoverViewer(gallery, covers, queue);
      gallery.addEventListener("click", event => {
        const button = event.target.closest("[data-cover-index]");
        if (button) openCover(Number(button.dataset.coverIndex), button);
      });
      if (directList && hasOffline(playlist)) {
        gallery.insertAdjacentHTML("beforeend", Offline.markup(playlist.id));
        Offline.mount(gallery.querySelector("#prayers-downloads"),{playlistId:playlist.id,offline:!navigator.onLine,pauseYouTube:yieldCoverPlayback});
        if(jumpToDownloads) {
          jumpToDownloads=false;
          requestAnimationFrame(()=>gallery.querySelector("#prayers-downloads")?.scrollIntoView({block:"start"}));
          return;
        }
      }
      window.scrollTo(0, searching ? 0 : galleryPositions.get(routeKey) || 0);
      if(autoplay) {
        const first=gallery.querySelector("[data-cover-index]");
        if(first)openCover(0,first);
      }
    } catch {
      if (gallery.isConnected && directList && playlist?.id===WTP_PLAYLIST) {
        // If the optional gallery index was unavailable, preserve the original
        // streaming/download route. Never strand saved tracks on missing covers.
        galleryActive="";document.body.classList.remove("cover-gallery-open");
        renderPlaylist(playlist,false);return;
      }
      if (gallery.isConnected) status.textContent = "The covers aren’t available right now. Try again when you’re online.";
    }
  }

  function setupCoverViewer(gallery, covers, queue) {
    gallery.insertAdjacentHTML("beforeend", `<dialog class="cover-viewer" aria-labelledby="cover-viewer-title">
      <div class="cover-viewer-surface">
      <div class="cover-stage">
        <div class="cover-deck">
          <div class="cover-slide cover-slide-prior" aria-hidden="true"><img alt="" draggable="false" data-sleeve-prior></div>
          <div class="cover-slide"><img alt="" draggable="false" data-sleeve-image></div>
          <div class="cover-slide cover-slide-following" aria-hidden="true"><img alt="" draggable="false" data-sleeve-following></div>
        </div>
      </div>
      <div class="cover-control-bar" role="group" aria-label="Cover player controls">
        ${playerTransport("prev", "data-sleeve-prev")}
        ${playerTransport("play", "data-sleeve-play")}
        ${playerTransport("next", "data-sleeve-next")}
        ${playerTransport("screen", "data-sleeve-art-full")}
        <button type="button" class="pill" data-sleeve-watch hidden>Watch ↗</button>
        <button type="button" class="pill" data-sleeve-close aria-label="Exit gallery" title="Exit gallery">Exit</button>
      </div>
      <div class="cover-accessible-status">
        <h2 id="cover-viewer-title"></h2><span data-sleeve-page role="status"></span>
        <p class="cover-viewer-playing" data-sleeve-playing aria-live="polite"></p>
      </div>
      <p class="cover-viewer-screen-help cover-floating-help" data-sleeve-screen-help role="status" hidden></p>
      </div>
    </dialog>`);
    const dialog = gallery.querySelector(".cover-viewer");
    const surface = dialog.querySelector(".cover-viewer-surface");
    const stage = dialog.querySelector(".cover-stage");
    const deck = dialog.querySelector(".cover-deck");
    const img = dialog.querySelector("[data-sleeve-image]");
    const qs = name => dialog.querySelector("[data-sleeve-" + name + "]");
    const points = new Map();
    const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
    let index = 0, scale = 1, x = 0, y = 0, opener, originalScroll, gesture;
    let slideTimer;
    const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
    const translate = distance => { deck.style.setProperty("--slide-distance",`${distance}px`); };
    const resetDeck = () => {
      clearTimeout(slideTimer); slideTimer=null;
      deck.classList.remove("is-coasting"); translate(0);
    };
    // Keep the list and moving slides lightweight. Only the open cover asks
    // for its larger original; do not swap in a missing-image stand-in.
    const sharpCoverUrls = new Map();
    let coverArtRevision = 0;
    const openArtwork = cover => {
      const revision = ++coverArtRevision;
      const ready = sharpCoverUrls.get(cover.videoId);
      img.onerror=()=>{if(cover.fallbackArt && img.src!==cover.fallbackArt)img.src=cover.fallbackArt;};
      img.src = ready || cover.art;
      if (!cover.autoArtwork || ready || !navigator.onLine) return;
      const url = `https://i.ytimg.com/vi/${cover.artVideoId || cover.videoId}/maxresdefault.jpg`;
      const full = new Image();
      full.src = url;
      full.decode().then(() => {
        if (full.naturalWidth < 800 || Math.abs(full.naturalWidth/full.naturalHeight - 16/9) > .03) return;
        if (sharpCoverUrls.size >= 24) sharpCoverUrls.delete(sharpCoverUrls.keys().next().value);
        sharpCoverUrls.set(cover.videoId,url);
        if (revision === coverArtRevision && dialog.open) img.src = url;
      }).catch(() => { /* Keep the original thumbnail when HD is unavailable. */ });
    };
    const coverAt = (name, item) => {
      const photo=qs(name);
      photo.hidden=!item;
      if(item) photo.src=sharpCoverUrls.get(item.videoId) || item.art; else photo.removeAttribute("src");
    };
    const updateImage = () => {
      // Bound the drag to the enlarged image, not the viewport or the next sleeve.
      const dx = Math.max(0,(img.offsetWidth * scale - stage.clientWidth) / 2);
      const dy = Math.max(0,(img.offsetHeight * scale - stage.clientHeight) / 2);
      x = clamp(x,-dx,dx); y = clamp(y,-dy,dy);
      img.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;
      stage.classList.toggle("zoomed", scale > 1.01);
    };
    const zoom = (factor, at) => {
      const next = clamp(factor,1,4);
      if (at) {
        const bounds=stage.getBoundingClientRect();
        const ox=at.x-bounds.left-bounds.width/2, oy=at.y-bounds.top-bounds.height/2;
        x=ox-(ox-x)*next/scale;
        y=oy-(oy-y)*next/scale;
      }
      scale=next; updateImage();
    };
    const reset = () => { scale=1; x=0; y=0; updateImage(); };
    const refreshTransport = () => {
      const current = state.queue[state.qi];
      const same = current?.videoId === covers[index].videoId;
      const playingStatus = current && !queueUnavailable && (queueAudioUrl ? !queueAudio.paused : state.playerReady && listening);
      qs("playing").textContent = current ? `${playingStatus ? "Playing" : "Selected"}: ${splitTitle(current.title).name}${queueAudioUrl ? (queueIsHosted ? " · Direct audio" : " · Saved audio") : " · YouTube"}` : "No song selected.";
      const transport = qs("play");
      const pauseThisSong = same && playingStatus;
      transport.textContent = pauseThisSong ? "❚❚ Pause" : "▶ Play";
      qs("prev").disabled=index===0;
      qs("next").disabled=index===covers.length-1;
      transport.setAttribute("aria-label", pauseThisSong ? "Pause " + covers[index].name : "Play this cover’s song: " + covers[index].name);
    };
    const show = target => {
      if (target < 0 || target >= covers.length) return;
      resetDeck();
      index = target;
      const cover = covers[index];
      coverAt("prior",covers[index-1]);
      coverAt("following",covers[index+1]);
      dialog.querySelector("h2").textContent = cover.name;
      qs("page").textContent = `${cover.artist} · ${index + 1} of ${covers.length}`;
      openArtwork(cover);
      img.alt = `Cover art for ${cover.name} by ${cover.artist}`;
      qs("watch").hidden=!remasterFor(cover.videoId);
      qs("watch").style.display=remasterFor(cover.videoId)?"":"none";
      qs("watch").setAttribute("aria-label","Watch "+cover.name+" lyric video on YouTube");
      reset();
      refreshTransport();
    };
    const start = () => {
      if (state.queue !== queue || state.queue[state.qi]?.videoId !== covers[index].videoId || queueUnavailable) startQueue(queue, index, false, true);
    };
    const stepCover = delta => { const target=index+delta; if(!covers[target])return; show(target); start(); };
    qs("prev").onclick=()=>stepCover(-1);
    qs("next").onclick=()=>stepCover(1);
    const point = e => ({x:e.clientX,y:e.clientY,t:e.timeStamp});
    const pinch = () => {
      const [a,b] = points.values();
      return {distance:Math.hypot(a.x-b.x,a.y-b.y), mid:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
    };
    stage.addEventListener("pointerdown", e => {
      if (e.button !== 0 || points.size >= 2 || slideTimer) return;
      stage.setPointerCapture(e.pointerId);
      points.set(e.pointerId,point(e));
      if (points.size === 1) gesture = {start:point(e), zoomed:scale>1.01, velocity:0};
      else {
        const p=pinch();
        resetDeck();
        gesture = {pinched:true, p};
      }
    });
    stage.addEventListener("pointermove", e => {
      const prior=points.get(e.pointerId);
      if (!prior) return;
      const here=point(e);
      points.set(e.pointerId,here);
      if (points.size === 2) {
        const next=pinch(), before=gesture.p;
        if (before.distance>0 && next.distance>0) {
          x+=next.mid.x-before.mid.x; y+=next.mid.y-before.mid.y;
          zoom(scale * next.distance / before.distance,next.mid);
        }
        gesture.p=next;
      } else if (scale>1.01) {
        x+=here.x-prior.x; y+=here.y-prior.y; updateImage();
      } else if (!gesture.pinched && !gesture.zoomed) {
        const dx=here.x-gesture.start.x, dy=here.y-gesture.start.y;
        if (!gesture.axis && Math.max(Math.abs(dx),Math.abs(dy))>8)
          gesture.axis=Math.abs(dx)>Math.abs(dy)*1.25?"horizontal":"vertical";
        if (gesture.axis==="horizontal") {
          const edge=(dx>0 && index===0)||(dx<0 && index===covers.length-1);
          translate(clamp(dx*(edge ? .22 : 1),-stage.clientWidth,stage.clientWidth));
          const dt=here.t-prior.t;
          if (dt>0) gesture.velocity=gesture.velocity*.2+(here.x-prior.x)/dt*.8;
          gesture.lastMove=here.t;
          gesture.dx=dx;
        }
      }
    });
    const settle = (target,distance,velocity) => {
      if (reducedMotion.matches) { if(target!==index)show(target);else resetDeck(); return; }
      const duration=clamp(230+(Math.abs(distance)/Math.max(1,stage.clientWidth))*80-Math.abs(velocity)*57,155,285);
      // Commit at most one sleeve; fast flicks coast farther, never skip tracks or covers.
      deck.style.setProperty("--slide-duration",`${duration}ms`);
      deck.classList.add("is-coasting");
      translate(target===index?0:stage.clientWidth*(target<index?1:-1));
      slideTimer=setTimeout(()=>{
        if(!dialog.open){resetDeck();return;}
        if(target!==index)show(target);else resetDeck();
      },duration+12);
    };
    const end = (e, allowSwipe) => {
      if (!points.has(e.pointerId)) return;
      points.delete(e.pointerId);
      if (points.size) return;
      if (gesture?.axis==="horizontal" && !gesture.pinched && !gesture.zoomed && scale<=1.01) {
        const dx=gesture.dx||0;
        const velocity=e.timeStamp-gesture.lastMove<115 ? gesture.velocity : 0;
        const directed=Math.sign(velocity)===Math.sign(dx);
        const release=Math.abs(dx)>=Math.max(55,stage.clientWidth*.16) ||
          (Math.abs(dx)>=22 && directed && Math.abs(velocity)>.38 && Math.abs(dx+velocity*115)>55);
        const target=allowSwipe && release ? clamp(index+(dx<0?1:-1),0,covers.length-1) : index;
        settle(target,dx,velocity);
      }
      gesture=null;
    };
    stage.addEventListener("pointerup", e => end(e,true));
    stage.addEventListener("pointercancel", e => end(e,false));
    img.addEventListener("load",updateImage);
    if ("ResizeObserver" in window) {
      const observer=new ResizeObserver(updateImage);
      observer.observe(stage);
      dialog.addEventListener("close",()=>observer.unobserve(stage));
      dialog.addEventListener("coveropen",()=>observer.observe(stage));
    }
    const syncArtFull = () => {
      const active=fullscreen()===surface;
      const button=qs("art-full");
      button.setAttribute("aria-pressed",String(active));
      button.setAttribute("aria-label",active?"Exit full screen art":"Full screen art");
      button.title=active ? "Exit full screen" : "Full screen";
      button.textContent=button.title;
    };
    const fullscreenHelp = () => {
      const tip=qs("screen-help");tip.hidden=false;
      tip.textContent="This browser keeps its top bar. If you opened the link in another app, tap its ⋮ menu and choose Open in Chrome. For no browser bar, use Chrome’s Install option and open Kingdom Groove Music from your Home screen.";
      tip.scrollIntoView?.({block:"nearest"});
    };
    const exitArtFull = () => {
      if(fullscreen()!==surface) return Promise.resolve();
      const exit=document.exitFullscreen||document.webkitExitFullscreen;
      if(!exit) return Promise.resolve();
      try{return Promise.resolve(exit.call(document)).catch(()=>{});}catch{return Promise.resolve();}
    };
    const expandArt = async (showHelp = false) => {
      if (fullscreen() === surface) return;
      const request = surface.requestFullscreen || surface.webkitRequestFullscreen;
      // The modal already fills the viewport if browser fullscreen is denied.
      if (!request) { if (showHelp) fullscreenHelp(); return; }
      try { await request.call(surface); syncArtFull(); }
      catch { if (showHelp) fullscreenHelp(); }
    };
    qs("art-full").onclick=async()=>{
      qs("screen-help").hidden=true;
      if(fullscreen()===surface){await exitArtFull();syncArtFull();return;}
      await expandArt(true);
    };
    qs("watch").onclick=()=>{
      const id=remasterFor(covers[index].videoId)?.[0];
      if(!id) return;
      if(!navigator.onLine) {toast("Reconnect to watch the lyric video. Your saved audio is still available.");return;}
      yieldCoverPlayback();
      view.querySelector("[data-off-audio]")?.pause();
      try {state.player?.pauseVideo?.();state.playlistPlayer?.pauseVideo?.();}catch{}
      window.open("https://www.youtube.com/watch?v="+id,"_blank","noopener");
    };
    qs("close").onclick=()=>dialog.close();
    qs("play").onclick=()=>{
      const selected = !queueUnavailable && state.queue === queue && state.queue[state.qi]?.videoId === covers[index].videoId && (queueAudioUrl || state.playerReady);
      const active = queueAudioUrl ? !queueAudio.paused : selected && [YT.PlayerState.PLAYING, YT.PlayerState.BUFFERING].includes(state.player.getPlayerState());
      if (!selected || !active) void expandArt();
      if (selected) $("#queue-toggle").click();
      else start();
    };
    dialog.addEventListener("keydown", e => {
      if (e.key==="+" || e.key==="=") { e.preventDefault();zoom(scale*1.35); }
      else if (e.key==="-") { e.preventDefault();zoom(scale/1.35); }
      else if (e.key==="0") { e.preventDefault();reset(); }
      else if (["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)) {
        if (scale>1.01) {
          e.preventDefault();
          if(e.key==="ArrowLeft")x+=48;if(e.key==="ArrowRight")x-=48;
          if(e.key==="ArrowUp")y+=48;if(e.key==="ArrowDown")y-=48;
          updateImage();
        } else if (e.key==="ArrowLeft" || e.key==="ArrowRight") {
          e.preventDefault();show(index + (e.key==="ArrowLeft"?-1:1));
        }
      }
    });
    dialog.addEventListener("close",() => {
      document.body.classList.remove("sleeve-open");
      void exitArtFull();
      document.removeEventListener("fullscreenchange",syncArtFull);
      document.removeEventListener("webkitfullscreenchange",syncArtFull);
      resetDeck(); points.clear();
      if(syncCoverTransport===refreshTransport) syncCoverTransport=null;
      if (!opener?.isConnected || !galleryActive) return;
      opener.focus({preventScroll:true});
      window.scrollTo(0,originalScroll);
    });
    return (target,button) => {
      opener=button; originalScroll=window.scrollY;
      show(target);
      dialog.showModal();
      document.body.classList.add("sleeve-open");
      dialog.dispatchEvent(new Event("coveropen"));
      document.addEventListener("fullscreenchange",syncArtFull);
      document.addEventListener("webkitfullscreenchange",syncArtFull);
      qs("screen-help").hidden=true;syncArtFull();
      syncCoverTransport=refreshTransport;
      qs("close").focus();
      void expandArt();
      start();
    };
  }

  // ── List ──────────────────────────────────────────────────
  async function renderList(p, autoplay = false) {
    if (buttonsOnly) return p ? renderPlaylist(p, autoplay) : (location.hash = "");
    setHeader(p ? p.name : "All songs", true);
    const q = p ? "" : state.q;
    state.q = "";
    view.innerHTML = `
      ${p && p.featured ? "" : p ? `<p class="crumb">${esc(p.section)}</p>` : ""}
      <div class="search-row">
        <input id="q" type="search" placeholder="Search by title…" value="${esc(q)}" autocomplete="off" enterkeyhint="search">
      </div>
      <div class="sorts" role="group" aria-label="Sort">
        ${Object.entries(SORTS).map(([k, v]) => `<button data-sort="${k}" class="${k === state.sort ? "on" : ""}">${v}</button>`).join("")}
      </div>
      <div class="list-bar"><span id="count"></span>
        <span><button id="play-all" class="pill">▶ Play</button> <button id="shuffle" class="pill">⤮ Shuffle</button></span>
      </div>
      <ol id="songs" class="songs"><li class="msg">Loading…</li></ol>
    `;
    window.scrollTo(0, 0);
    if (!p) view.querySelector(".sorts [data-sort=list]").hidden = true;

    const qi = $("#q");
    let t;
    qi.oninput = () => { clearTimeout(t); t = setTimeout(draw, 120); };
    qi.onkeydown = (e) => e.key === "Enter" && qi.blur();
    view.querySelector(".sorts").onclick = (e) => {
      const k = e.target.dataset.sort;
      if (!k) return;
      state.sort = k;
      try { localStorage.setItem("sort", k); } catch { /* In-memory sorting still works. */ }
      view.querySelectorAll(".sorts button").forEach((b) => b.classList.toggle("on", b.dataset.sort === k));
      draw();
    };
    $("#play-all").onclick = () => startQueue(state.shown, 0);
    $("#shuffle").onclick = () => startQueue(shuffle([...state.shown]), 0);
    $("#songs").onclick = (e) => {
      const li = e.target.closest("[data-i]");
      if (li) startQueue(state.shown, +li.dataset.i);
    };

    const token = (state.token = {});
    try {
      const lists = await Promise.all((p ? [p] : playlists).map(load));
      if (token !== state.token) return;
      const seen = new Set();
      state.songs = lists.flat().filter((s) => !seen.has(s.videoId) && seen.add(s.videoId));
      if (!p && state.sort === "list") state.sort = "newest";
      draw();
    } catch (e) {
      if (token !== state.token) return;
      $("#songs").innerHTML = `<li class="msg">Couldn't load from YouTube: ${esc(e.message)}</li>`;
    }
  }

  // ── Simple mode: one playlist, played whole by YouTube's player ──
  function renderPlaylist(p, autoplay = false) {
    const playlistUrl = `https://www.youtube.com/playlist?list=${encodeURIComponent(p.id)}`;
    const hasDownloads = hasOffline(p) && !!Offline;
    const offlinePrayers = hasDownloads && !navigator.onLine;
    const youtubeLink = (extraClass = "") => `<a class="pill ${extraClass}" data-youtube-handoff href="${playlistUrl}" target="_blank" rel="noopener">Open in YouTube ↗</a>`;
    setHeader(p.featured ? `${p.section} · All Tracks` : p.name, true);
    view.innerHTML = `
      <p class="crumb">${esc(p.section)}</p>
      ${p.note ? `<p class="section-intro">${esc(p.note)}</p>` : ""}
      <section class="player-panel pl-panel" aria-label="${esc(p.name)} player" ${offlinePrayers ? "hidden" : ""}>
        <div class="pl-frame"><div id="pl-player"></div></div>
        <div class="player-rail" data-off-continue hidden style="display:none"></div>
        <div class="player-rail">
        <p class="autoplay-note" id="autoplay-note" role="status" hidden>Tap Play to start listening.</p>
        <div class="transport" role="group" aria-label="Playback controls">
          ${playerTransport("prev", 'id="pl-prev"', true)}
          ${playerTransport("play", 'id="pl-play"', true)}
          ${playerTransport("next", 'id="pl-next"', true)}
          ${playerTransport("screen", 'id="pl-screen"')}
          ${hasDownloads?'<button type="button" class="pill" data-current-offline hidden>Download song</button>':""}
        </div>
        <div class="pl-full-handoff"><button id="pl-full-shuffle" class="pill" disabled>⤮ Shuffle</button>${youtubeLink()}</div>
        </div>
      </section>
      <div class="pl-actions" ${offlinePrayers ? "hidden" : ""}>
        <button id="pl-shuffle" class="pill" disabled>⤮ Shuffle</button>
        ${youtubeLink()}
      </div>
      ${hasDownloads ? Offline.markup(p.id) : ""}`;
    window.scrollTo(0, 0);
    if (hasDownloads) {
      Offline.mount(view.querySelector("#prayers-downloads"), {
        playlistId:p.id,offline: offlinePrayers,
        pauseYouTube: () => { yieldCoverPlayback(); try { state.playlistPlayer?.pauseVideo(); } catch {} },
      });
      if(jumpToDownloads){jumpToDownloads=false;requestAnimationFrame(()=>view.querySelector("#prayers-downloads")?.scrollIntoView({block:"start"}));}
      if (offlinePrayers) return;
    }
    let pl, ready = false, started = false, autoExpanded = false;
    const autoExpand = (native = false) => {
      if (autoExpanded) return;
      autoExpanded = true;
      goFull(panel, { native });
    };
    const panel = view.querySelector(".pl-panel");
    const playButton = $("#pl-play");
    const autoplayNote = $("#autoplay-note");
    const offlineSlot = panel.querySelector("[data-off-continue]");
    let local = null, latest = null, streamActive = false, buffering = false, lastAdvance = 0;
    function remember() {
      try {
        const get = read => { try { return read(); } catch { return undefined; } };
        const order = get(() => pl.getPlaylist());
        const valid = id => /^[a-zA-Z0-9_-]{11}$/.test(id || "");
        const videoId = [get(() => pl.getVideoData().video_id),
          get(() => new URL(pl.getVideoUrl(),"https://www.youtube.com").searchParams.get("v")),
          get(() => order[pl.getPlaylistIndex()])].find(valid);
        const observed = Number(get(() => pl.getCurrentTime()));
        if (!videoId) return;
        const prior = latest?.videoId === videoId ? latest.at : 0;
        const at = !Number.isFinite(observed) || observed < 0 ||
          (!navigator.onLine && observed === 0 && prior > 1) ? prior : observed;
        if (!latest || latest.videoId !== videoId || at > latest.at + .05) lastAdvance = Date.now();
        latest = {videoId,at,order:Array.isArray(order)&&order.includes(videoId)?order:
          latest?.order?.includes(videoId)?latest.order:[videoId]};
      } catch { /* Keep the last known stream position if the iframe stops answering. */ }
    }
    let networkLostAt = null, offlineStalled = false, retryStream = false;
    const savedPlay = () => view.querySelector('[data-off-action="play-all"]:not([hidden])');
    const showNetworkNote = message => {
      autoplayNote.textContent = message;
      autoplayNote.dataset.connection = "true";
      autoplayNote.hidden = false;
    };
    const clearNetworkNote = () => {
      autoplayNote.hidden = true;
      delete autoplayNote.dataset.connection;
    };
    function refreshOfflineControls() {
      $("#pl-prev").disabled = $("#pl-next").disabled = offlineStalled;
      $("#pl-shuffle").disabled = $("#pl-full-shuffle").disabled = offlineStalled;
      playButton.disabled = !ready || (offlineStalled && !savedPlay());
      if (offlineStalled) {
        const button = savedPlay();
        playButton.textContent = button ? "▶ Play saved songs" : "▶ Play";
        showNetworkNote(button
          ? "Connection lost. This song isn’t saved here. You can play your saved songs instead."
          : "Connection lost. No saved copy is available. Reconnect to keep listening.");
      }
    }
    let localEvents = null;
    function returnToStream(index) {
      localEvents?.abort(); localEvents = null;
      local?.release(); local = null; latest = null;
      offlineSlot.hidden = true; offlineSlot.style.display = "none";
      panel.querySelector(".pl-frame").style.display = "";
      if (!panel.isConnected) return;
      if (!navigator.onLine) return;
      streamActive = true;
      pl.playVideoAt(index);
    }
    function startSavedFirst() {
      if (!hasDownloads || !ready) return false;
      let order;
      try { order=pl.getPlaylist(); } catch { return false; }
      if (!Array.isArray(order) || !/^[a-zA-Z0-9_-]{11}$/.test(order[0]||"")) return false;
      latest={videoId:order[0],at:0,order};
      return handOff(true);
    }
    function handOff(preferSaved = false) {
      if (!hasDownloads || local || !latest || !panel.isConnected || !streamActive) return false;
      if (view.querySelector("[data-off-audio]")?.getAttribute("src")) return false;
      local = Offline?.resumeSaved(latest.videoId,latest.at,latest.order,offlineSlot,
        preferSaved ? returnToStream : null);
      if (!local) return false;
      started = true;buffering = false;streamActive = false;offlineStalled = false;retryStream = false;
      localEvents?.abort(); localEvents = new AbortController();
      const opts = {signal:localEvents.signal};
      refreshOfflineControls();
      try {pl.pauseVideo();} catch {}
      updateListening(false);
      offlineSlot.style.display = "";offlineSlot.hidden = false;
      panel.querySelector(".pl-frame").style.display = "none";
      const update = () => {
        playButton.textContent = local.audio.paused ? "▶ Resume audio" : "❚❚ Pause";
        if (!local.audio.paused) {clearNetworkNote();updateHandoff();}
      };
      const blocked = () => {
        if (!panel.isConnected || !local?.audio.paused) return;
        update();
        showNetworkNote("Tap Resume audio to keep listening.");
      };
      local.audio.addEventListener("play",update,opts);
      local.audio.addEventListener("pause",update,opts);
      local.audio.addEventListener("ended",update,opts);
      local.audio.addEventListener("error",()=>{
        if (panel.isConnected) showNetworkNote(local?.source?.()==="direct" ? "Couldn’t start direct audio. Retry or open in YouTube." : "Couldn’t play this saved copy. Resave it when you’re online.");
      },opts);
      clearNetworkNote();
      update();
      local.started?.catch(blocked);
      return true;
    }
    function checkOfflineStream() {
      if (!streamActive || local || navigator.onLine || !panel.isConnected) return;
      if (view.querySelector("[data-off-audio]")?.getAttribute("src")) return;
      networkLostAt ??= Date.now();
      remember();
      if (handOff()) return;
      const stalled = buffering || Date.now()-Math.max(networkLostAt,lastAdvance)>=4000;
      if (!stalled && !offlineStalled) return;
      if (!offlineStalled) { offlineStalled = true;updateListening(false); }
      refreshOfflineControls();
    }
    // All simple-mode playlists share network-loss feedback, even without an offline catalog.
    {
      state.onNetwork = event => {
        if (local || view.querySelector("[data-off-audio]")?.getAttribute("src")) return true;
        if (event === "offline") checkOfflineStream();
        else {
          networkLostAt = null;
          if (offlineStalled) {
            offlineStalled = false;
            retryStream = true;
            playButton.textContent = "▶ Play";
            showNetworkNote("Back online. Tap Play to continue streaming.");
            refreshOfflineControls();
          }
        }
        return true;
      };
      const timer = setInterval(()=>{
        if (!streamActive || local || !panel.isConnected) return;
        if (!navigator.onLine) return checkOfflineStream();
        if (retryStream) return;
        remember();
        if (buffering && Date.now()-lastAdvance>=6500) handOff();
      },1000);
      state.releaseNetwork = () => clearInterval(timer);
    }
    const make = () => {
      if (!panel.isConnected) return;
      pl = state.playlistPlayer = new YT.Player("pl-player", {
        playerVars: { listType: "playlist", list: p.id, playsinline: 1, rel: 0, controls: 1, fs: 0, origin: location.origin, autoplay: 0 },
        events: {
          onReady: async (e) => {
            // Give saved copies first refusal; an iframe often loads before IndexedDB.
            if(hasDownloads)await Promise.race([Offline?.ready?.(),new Promise(r=>setTimeout(r,1800))]);
            if(!panel.isConnected)return;
            ready = true;
            panel.querySelectorAll("button").forEach(b => b.disabled = false);
            $("#pl-shuffle").disabled = false;
            if (autoplay && e.target.getPlayerState() !== YT.PlayerState.PLAYING) {
              streamActive=true;
              if (!startSavedFirst()) e.target.playVideo();
            }
          },
          onAutoplayBlocked: () => {
            if (!panel.isConnected) return;
            playButton.textContent = "▶ Play";
            autoplayNote.hidden = false;
          },
          onStateChange: (e) => {
            if (!panel.isConnected || local) return;
            buffering = e.data === YT.PlayerState.BUFFERING;
            if (!navigator.onLine && streamActive && e.data !== YT.PlayerState.PLAYING) {
              checkOfflineStream();
              if (offlineStalled || local) return;
            }
            playerWakeState(e.data);
            if (e.data === YT.PlayerState.PLAYING) {
              yieldCoverPlayback();
              streamActive = true;retryStream = false;remember();
              if (navigator.onLine && handOff(true)) { autoExpand(); return; }
              if (navigator.onLine && autoplayNote.dataset.connection) clearNetworkNote();
              if (!navigator.onLine) {
                checkOfflineStream();
                if (offlineStalled || local) return;
              }
            } else if (!buffering && (navigator.onLine || !streamActive)) {
              streamActive = false;
            } else if (buffering && streamActive && !navigator.onLine && handOff()) return;
            if(e.data===YT.PlayerState.BUFFERING)Offline?.setCurrent(panel.querySelector("[data-current-offline]"),null);
            const playing = e.data === YT.PlayerState.PLAYING || e.data === YT.PlayerState.BUFFERING;
            if (e.data === YT.PlayerState.PLAYING) {
              started = true;
              autoplayNote.hidden = true;
              updateHandoff();
              autoExpand();
            }
            playButton.textContent = playing ? "❚❚ Pause" : "▶ Play";
          },
          onError: () => {
            if (local) return;
            if (!navigator.onLine && streamActive) {
              buffering = true;
              checkOfflineStream();
              return;
            }
            updateListening(false);
            toast("Can't play this song here. Try Next or Open in YouTube.");
          },
        },
      });
    };
    function updateHandoff() {
      let url = playlistUrl, exact = false, currentVideo=null;
      if (ready && started) {
        try {
          const current = new URL(pl.getVideoUrl() || playlistUrl, "https://www.youtube.com");
          const id = local?.currentVideo() || current.searchParams.get("v") || pl.getPlaylist()?.[pl.getPlaylistIndex()];
          if (/^[a-zA-Z0-9_-]{11}$/.test(id || "")) {
            const watch = new URL("https://www.youtube.com/watch");
            watch.searchParams.set("v", id);
            watch.searchParams.set("list", p.id);
            const elapsed = Number(local ? local.audio.currentTime : pl.getCurrentTime());
            if (Number.isFinite(elapsed) && elapsed >= 1) watch.searchParams.set("t", `${Math.floor(elapsed)}s`);
            url = watch.href;
            exact = true;
            currentVideo=id;
          }
        } catch { /* Playlist link is the fallback. */ }
      }
      view.querySelectorAll("[data-youtube-handoff]").forEach(a => a.href = url);
      Offline?.setCurrent(panel.querySelector("[data-current-offline]"),currentVideo);
      return exact;
    }
    view.querySelectorAll("[data-youtube-handoff]").forEach(a => {
      a.addEventListener("focus", updateHandoff);
      a.addEventListener("pointerdown", updateHandoff);
      a.addEventListener("click", (e) => {
        const exact = updateHandoff();
        if (exact && e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
          streamActive = false;
          if(local) local.audio.pause();
          else try { pl.pauseVideo(); } catch {}
        }
      });
    });
    state.apiReady ? make() : (state.onApi = make);
    if (autoplay) autoExpand(true);
    $("#pl-screen").onclick = () => { autoExpanded = true; toggleScreen(panel); };
    $("#pl-prev").onclick = () => { if (local) local.prev(); else if (ready) pl.previousVideo(); };
    $("#pl-next").onclick = () => { if (local) local.next(); else if (ready) pl.nextVideo(); };
    playButton.onclick = () => {
      if (local) {
        if (local.audio.paused) {
          void goFull(panel);
          void local.audio.play().catch(()=>{
            if (!panel.isConnected || !local?.audio.paused) return;
            showNetworkNote("Couldn’t resume this recording. Tap Play to retry.");
          });
        } else local.audio.pause();
        return;
      }
      if (!ready) return;
      if (offlineStalled) {
        const button = savedPlay();
        if (!button) return;
        streamActive = false;
        closeScreen(panel);
        button.click();
        view.querySelector("#prayers-downloads")?.scrollIntoView({block:"start"});
        return;
      }
      clearNetworkNote();
      if (retryStream) {
        retryStream = false;streamActive = true;
        if (latest) {
          try {
            const id = pl.getVideoData?.()?.video_id || pl.getPlaylist?.()?.[pl.getPlaylistIndex?.()];
            if (id === latest.videoId) pl.seekTo(latest.at,true);
          } catch {}
        }
        pl.playVideo();
        return;
      }
      const phase = pl.getPlayerState();
      if (phase === YT.PlayerState.PLAYING || phase === YT.PlayerState.BUFFERING) {streamActive=false;return pl.pauseVideo();}
      autoExpanded = true;
      streamActive = true;
      void goFull(panel);
      if (!started) {
        if (startSavedFirst()) return;
        started = true; pl.playVideoAt(0);
      } else pl.playVideo();
    };
    $("#pl-shuffle").onclick = $("#pl-full-shuffle").onclick = () => {
      if (local) {
        if(local.source?.()!=="direct" || !navigator.onLine){local.shuffle();return;}
        localEvents?.abort();localEvents=null;local.release();local=null;latest=null;
        offlineSlot.hidden=true;offlineSlot.style.display="none";
        panel.querySelector(".pl-frame").style.display="";
      }
      if (!ready || offlineStalled) return;
      started = true;
      streamActive = true;
      autoExpanded = true;
      void goFull(panel);
      pl.setShuffle(true);
      pl.playVideoAt(0);
    };
  }

  function draw() {
    const words = norm($("#q")?.value || "").split(/\s+/).filter(Boolean);
    let list = state.songs.filter((s) => { const t = norm(s.title); return words.every((w) => t.includes(w)); });
    const name = (s) => norm(splitTitle(s.title).name);
    const cmp = {
      newest: (a, b) => (b.date || "").localeCompare(a.date || ""),
      oldest: (a, b) => (a.date || "").localeCompare(b.date || ""),
      az: (a, b) => name(a).localeCompare(name(b)),
      za: (a, b) => name(b).localeCompare(name(a)),
      list: (a, b) => a.pos - b.pos,
    }[state.sort];
    list = [...list].sort(cmp);
    state.shown = list;
    $("#count").textContent = `${list.length} song${list.length === 1 ? "" : "s"}`;
    const cur = state.queue[state.qi]?.videoId;
    $("#songs").innerHTML = list.length
      ? list.map((s, i) => {
          const { name, rest } = splitTitle(s.title);
          return `<li data-i="${i}" data-v="${esc(s.videoId)}" class="${s.videoId === cur ? "playing" : ""}">
            <img src="${esc(s.thumb)}" alt="" loading="lazy">
            <div class="meta"><div class="name">${esc(name)}</div><div class="sub">${esc(rest)}</div></div>
            <div class="date">${fmtDate(s.date)}</div>
          </li>`;
        }).join("")
      : `<li class="msg">No songs match.</li>`;
  }

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // ── Player ────────────────────────────────────────────────
  function startQueue(list, i, full = true, preferSaved = false) {
    if (!list.length) return;
    if (list[i].demo) return toast("Preview mode — add your API key in config.js to play real songs.");
    state.queue = list;
    queuePrefersSaved = preferSaved;
    state.errors = 0;
    play(i);
    if (full) goFull($("#player-wrap"));
  }

  // Keep a single audio element alive in the document for the whole app session.
  // The mobile OS can expose it as a media notification independently of the artwork.
  const queueAudio = new Audio();
  queueAudio.hidden=true;
  queueAudio.setAttribute("aria-hidden","true");
  document.body.appendChild(queueAudio);
  let queueAudioUrl = "", queueRequest = 0, queuePrefersSaved = false, queueUnavailable = false;
  let queueLoading = false, queueOwnsMediaSession = false, queueIsHosted = false;
  for (const event of ["playing", "pause", "ended"]) queueAudio.addEventListener(event, () => {
    if (!queueAudioUrl) return;
    updateListening(!queueAudio.paused && !queueAudio.ended);
    if(queueOwnsMediaSession&&navigator.mediaSession)try{navigator.mediaSession.playbackState=queueAudio.paused||queueAudio.ended?"paused":"playing";}catch{}
    syncCoverTransport?.();
    if (event === "ended") next();
  });
  queueAudio.addEventListener("error", () => {
    if (!queueAudioUrl || queueAudio.currentSrc !== queueAudioUrl) return;
    const hosted=queueIsHosted;
    stopQueueAudio();
    if(hosted && navigator.onLine && state.queue[state.qi] && !state.queue[state.qi].videoId.startsWith("local-")) {
      if(state.playerReady) state.player.loadVideoById(streamId(state.queue[state.qi]));
      else ensurePlayer();
      syncCoverTransport?.();return;
    }
    queueUnavailable=true;
    toast("Couldn’t play the saved copy. Try resaving it.");
    syncCoverTransport?.();
  });

  // Merely browsing another list does not stop local music. A newly started
  // player does take the audio output, so two tracks cannot play over each other.
  function yieldCoverPlayback() {
    if (!queueLoading && !queueAudioUrl && !queuePrefersSaved) return;
    ++queueRequest; queueLoading=false; queueUnavailable=true;
    stopQueueAudio();
    try {state.player?.pauseVideo?.();} catch {}
  }

  function stopQueueAudio() {
    if (!queueAudioUrl) return;
    const old=queueAudioUrl;
    queueAudioUrl="";
    queueIsHosted=false;
    queueAudio.pause();
    queueAudio.removeAttribute("src");
    queueAudio.load();
    if(old.startsWith("blob:")) URL.revokeObjectURL(old);
    if(queueOwnsMediaSession && navigator.mediaSession) {
      try {navigator.mediaSession.playbackState="none";navigator.mediaSession.metadata=null;} catch {}
      for(const action of ["play","pause","nexttrack","previoustrack"])
        try {navigator.mediaSession.setActionHandler(action,null);} catch {}
      queueOwnsMediaSession=false;
    }
    const frame=state.player?.getIframe?.();
    if(frame)frame.hidden=false;
    updateListening(false);
  }

  function playQueueAudio() {
    queueAudio.play().catch(() => {
      if(queueAudioUrl && queueAudio.paused) toast(queueIsHosted ? "Tap Play to start audio." : "Tap Play to start your saved song.");
      syncCoverTransport?.();
    });
  }

  async function play(i,{skipUnsaved=false,direction=1}={}) {
    const s = state.queue[i];
    if (!s) return;
    const request = ++queueRequest;
    queueLoading=true;
    queueUnavailable = false;
    state.qi = i;
    // Suspend a prior selection while looking up the exact recording.
    try { state.player?.pauseVideo?.(); } catch {}
    updateListening(false);
    stopQueueAudio();
    const saved = queuePrefersSaved ? await Offline?.readSavedAudio?.(s.videoId).catch(()=>null) : null;
    if (request!==queueRequest) return;
    queueLoading=false;
    if (queuePrefersSaved && !saved && !navigator.onLine) {
      const nextIndex=i+direction;
      if(skipUnsaved && state.queue[nextIndex]) return play(nextIndex,{skipUnsaved,direction});
      queueUnavailable = true;
      updateListening(false);
      syncCoverTransport?.();
      toast(skipUnsaved ? "No more saved songs in this gallery." : "This song isn’t saved on this device. Reconnect to play it.");
      return;
    }
    const { name, rest } = splitTitle(s.title);
    $("#now-title").textContent = name;
    $("#now-sub").textContent = rest;
    $("#player-wrap").hidden = false;
    document.querySelectorAll(".songs li").forEach((li) => li.classList.toggle("playing", li.dataset.v === s.videoId));
    const hosted = queuePrefersSaved && !saved && navigator.onLine ? Offline?.directAudio?.(s.videoId) : null;
    if (saved || hosted) {
      const frame=state.player?.getIframe?.();
      if(frame)frame.hidden=true;
      queueIsHosted=Boolean(hosted);
      queueAudioUrl=saved?URL.createObjectURL(saved):hosted;
      queueAudio.preload="auto";
      queueAudio.src=queueAudioUrl;
      if(navigator.mediaSession && "MediaMetadata" in window) {
        try {
          navigator.mediaSession.metadata=new MediaMetadata({title:name,artist:rest});
          queueOwnsMediaSession=true;
          navigator.mediaSession.playbackState="paused";
        } catch {}
        for(const [action, fn] of Object.entries({
          play:playQueueAudio, pause:()=>queueAudio.pause(), nexttrack:next,
          previoustrack:()=>$("#prev").click()
        })) try {navigator.mediaSession.setActionHandler(action,fn);} catch {}
      }
      playQueueAudio();
    } else if (s.videoId.startsWith("local-")) {
      queueUnavailable=true;
      toast("Couldn’t open this recording. Reconnect and retry.");
    } else if (state.playerReady) state.player.loadVideoById(streamId(s));
    else ensurePlayer();
    syncCoverTransport?.();
  }

  function ensurePlayer() {
    if (state.player || !state.apiReady || state.qi < 0 || queueLoading || queueAudioUrl || queueUnavailable) return;
    state.player = new YT.Player("player", {
      videoId: streamId(state.queue[state.qi]),
      playerVars: { autoplay: 1, playsinline: 1, rel: 0, controls: 1, fs: 0, origin: location.origin },
      events: {
        onReady: (e) => {
          state.playerReady = true;
          if(queueLoading || queueAudioUrl || queueUnavailable) { e.target.pauseVideo(); return; }
          const v = streamId(state.queue[state.qi]);
          if (v && e.target.getVideoData?.().video_id !== v) e.target.loadVideoById(v);
          else e.target.playVideo();
        },
        onStateChange: (e) => {
          if(queueLoading || queueAudioUrl || queueUnavailable) return;
          playerWakeState(e.data);
          syncCoverTransport?.();
          if (e.data === YT.PlayerState.PLAYING) state.errors = 0;
          if (e.data === YT.PlayerState.ENDED) next();
        },
        onError: () => {
          if(queueLoading || queueAudioUrl || queueUnavailable) return;
          updateListening(false);
          if (++state.errors < 5) { toast("That song can't play here — skipping."); next(); }
        },
      },
    });
  }
  window.onYouTubeIframeAPIReady = () => { state.apiReady = true; state.onApi?.(); state.onApi = null; ensurePlayer(); };

  function next() { if (state.qi < state.queue.length - 1) play(state.qi + 1,{skipUnsaved:true}); }
  $("#player-wrap").classList.add("player-panel");
  $("#queue-screen").onclick = () => toggleScreen($("#player-wrap"));
  $("#queue-toggle").onclick = (event) => {
    if(queueLoading) return;
    if(queueUnavailable) {void play(state.qi);return;}
    if(queueAudioUrl) {if(queueAudio.paused)playQueueAudio();else queueAudio.pause();return;}
    if (!state.playerReady) return;
    const p = state.player;
    if (p.getPlayerState() === YT.PlayerState.PLAYING || p.getPlayerState() === YT.PlayerState.BUFFERING) p.pauseVideo();
    else {
      // The art viewer reuses this control through a synthetic click. Keep
      // that modal visible instead of expanding the video behind it.
      if (event.isTrusted) void goFull($("#player-wrap"));
      p.playVideo();
    }
  };
  $("#next").onclick = next;
  $("#prev").onclick = () => {
    if(queueAudioUrl && queueAudio.currentTime > 4) queueAudio.currentTime=0;
    else if (!queueAudioUrl && !queueUnavailable && state.playerReady && state.player.getCurrentTime() > 4) state.player.seekTo(0);
    else if (state.qi > 0) play(state.qi - 1,{skipUnsaved:true,direction:-1});
  };

  // The guide lives on the page visitors want to save. Drag anywhere on it except a control.
  function setupShortcutWalkthrough() {
    const card = $("#shortcut-walkthrough"), title = $("#walk-title");
    const back = $("#walk-back"), next = $("#walk-next"), address = $("#walk-address");
    const guides = {
      android:{label:"Android shortcut",steps:[
        {title:"Open this page in Chrome",body:"Already in Chrome? Tap Next step. If you opened this from a message, tap that app’s three dots (⋮), then tap Open in Chrome or Open in browser.",example:"⋮  →  Open in Chrome",copy:"guide",hint:"Only if you don’t see Open in Chrome:"},
        {title:"Tap Chrome’s three dots",body:"Now look beside Chrome’s address bar. Tap its three dots. Choose Install and create shortcut. On some phones it says Add to Home screen.",example:"⋮  →  Install and create shortcut"},
        {title:"Install Kingdom Groove Music",body:"Choose Install app if available. Otherwise choose Add to Home screen. Keep the name Kingdom Groove Music and open it once while connected.",example:"Install app  →  Open once online"},
        {title:"Find the new icon",body:"Go to your phone’s Home screen and look for Kingdom Groove Music. If it isn’t on the first screen, swipe to the next one. Tap the icon anytime to come back.",example:"Kingdom Groove Music  ·  Home screen"}
      ]},
      iphone:{label:"iPhone shortcut",steps:[
        {title:"Open this page in Safari",body:"Already in Safari? Tap Next step. If a message opened this page, look in its menu or Share options for Open in Safari. If you don’t see it, copy the guide link, then paste it into Safari’s address bar.",example:"Open in Safari",copy:"guide",hint:"Only if you don’t see Open in Safari:"},
        {title:"Tap Share in Safari",body:"Look for a square with an arrow pointing up. If you don’t see Share, tap More (⋯) first.",example:"↑  Share"},
        {title:"Add it to your Home Screen",body:"Scroll down and tap Add to Home Screen. If that option is missing, look under Edit Actions. If you see Open as Web App, turn it off to keep opening in Safari. Then tap Add.",example:"Add to Home Screen  →  Add"},
        {title:"Find the new icon",body:"Go to your iPhone’s Home Screen and look for Kingdom Groove Music. Tap it whenever you want to listen.",example:"Kingdom Groove Music  ·  Home Screen"}
      ]},
      windows:{label:"Windows shortcut",steps:[
        {title:"Copy the music link",body:"Click Copy music link below. This copies the music page itself, not the guide.",example:"Copy music link",copy:"music",hint:"Click once, then go to the next step:"},
        {title:"Make a desktop shortcut",body:"Go to your Windows desktop. Right-click an empty spot. Move the pointer over New, then click Shortcut.",example:"Right-click desktop  →  New  →  Shortcut"},
        {title:"Paste the link",body:"Click in the box that asks for the location. Press Ctrl + V to paste the music link, then click Next.",example:"Ctrl + V  →  Next"},
        {title:"Name it and finish",body:"Type Kingdom Groove Music, then click Finish. Double-click the new desktop icon whenever you want to listen.",example:"Kingdom Groove Music  →  Finish"}
      ]},
      mac:{label:"Mac shortcut",steps:[
        {title:"Open this page in Safari",body:"Already in Safari? Tap Next step. Otherwise, copy the guide link and paste it into Safari’s address bar. Leave a bit of your desktop showing next to Safari.",example:"Safari  ·  Kingdom Groove Music",copy:"guide",hint:"Only if you’re not already in Safari:"},
        {title:"Highlight the music page address",body:"Press Command + L to highlight the address at the top of Safari. This is the address of the music page, not a separate app.",example:"⌘ + L  →  Highlight the address"},
        {title:"Drag the link onto the desktop",body:"Click and hold the highlighted address. Drag it to a blank part of your desktop and let go. If the page icon appears beside the address, you can drag that instead.",example:"Website address  →  Desktop"},
        {title:"Find your new shortcut",body:"Double-click the new shortcut whenever you want to listen. Nothing was installed.",example:"Kingdom Groove Music  ·  Desktop"}
      ]}
    };
    let device="android";
    const isDevice = key => Object.prototype.hasOwnProperty.call(guides,key);
    const steps = () => guides[device].steps;
    const copyUrl = mode => {
      const url=new URL(location.pathname,location.origin);
      if(mode==="guide")url.searchParams.set("guide",device);
      return url.href;
    };
    const fingers = new Map();
    let step=0, zoom=1, gesture=null, origin=null;
    const bounds = () => {
      const v=window.visualViewport;
      return {l:v?.offsetLeft??0,t:v?.offsetTop??0,w:v?.width??innerWidth,h:v?.height??innerHeight};
    };
    const clamp=(n,min,max)=>Math.max(min,Math.min(n,Math.max(min,max)));
    function paintScale(z,b){
      card.style.setProperty("--walk-zoom",String(z));
      const width=Math.min(b.w-18,Math.min(420,b.w*.86)*z);
      card.style.width=`${width}px`;
    }
    function fitScale(requested){
      const b=bounds();
      let z=clamp(requested,.62,1.72);
      paintScale(z,b);
      if(card.scrollHeight>b.h-18){
        let lo=.62, hi=z;
        for(let i=0;i<6;i++){
          const m=(lo+hi)/2;paintScale(m,b);
          if(card.scrollHeight<=b.h-18)lo=m;else hi=m;
        }
        z=lo;
      }
      zoom=z;paintScale(z,b);
    }
    function position(x,y){
      const b=bounds(), r=card.getBoundingClientRect();
      card.style.left=`${clamp(x,b.l+8,b.l+b.w-r.width-8)}px`;
      card.style.top=`${clamp(y,b.t+8,b.t+b.h-r.height-8)}px`;
    }
    function redraw(){
      const s=steps()[step], old=card.getBoundingClientRect();
      $("#walk-device").textContent=guides[device].label;
      $("#walk-number").textContent=`Step ${step+1} of ${steps().length}`;
      title.textContent=s.title;
      $("#walk-copy").textContent=s.body;
      $("#walk-example").textContent=s.example;
      $("#walk-utilities").hidden=!s.copy;
      address.hidden=true;
      if(s.copy){
        address.value=copyUrl(s.copy);
        $("#walk-fallback").textContent=s.hint||"";
        $("#walk-copy-link").textContent=s.copy==="music"?"Copy music link":"Copy guide link";
      }
      $("#walk-status").textContent="";
      back.hidden=step===0;
      next.textContent=step===steps().length-1?"Done":"Next step ›";
      fitScale(zoom);position(old.left,old.top);
      card.scrollTop=0;title.focus({preventScroll:true});
    }
    function open(key,from=null){
      if(!isDevice(key))return;
      device=key;origin=from;step=0;zoom=1;card.hidden=false;redraw();
      const b=bounds(), r=card.getBoundingClientRect();
      position(b.l+(b.w-r.width)/2,b.t+b.h-r.height-12);
    }
    function close(){
      if(card.hidden)return;
      fingers.clear();gesture=null;card.hidden=true;
      if(origin?.isConnected)origin.focus({preventScroll:true});
    }
    function centerAndDistance(){
      const [a,b]=[...fingers.values()];
      return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))}:{...a,d:0};
    }
    function rebase(){
      if(!fingers.size){gesture=null;return;}
      const p=centerAndDistance(),r=card.getBoundingClientRect();
      gesture={x:p.x,y:p.y,d:p.d,z:zoom,left:r.left,top:r.top,
        fx:clamp((p.x-r.left)/Math.max(1,r.width),0,1),fy:clamp((p.y-r.top)/Math.max(1,r.height),0,1)};
    }
    function release(e){
      if(fingers.delete(e.pointerId))rebase();
    }
    card.addEventListener("pointerdown",e=>{
      if(e.button!==0||fingers.size===2||(!fingers.size&&e.target.closest("button,input,a")))return;
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      card.setPointerCapture(e.pointerId);
      rebase();e.preventDefault();
    });
    card.addEventListener("pointermove",e=>{
      if(!gesture||!fingers.has(e.pointerId))return;
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      const p=centerAndDistance(),g=gesture;
      if(g.d&&p.d){
        fitScale(g.z*p.d/g.d);
        const r=card.getBoundingClientRect();
        position(p.x-g.fx*r.width,p.y-g.fy*r.height);
      }else position(g.left+p.x-g.x,g.top+p.y-g.y);
    });
    for(const evt of ["pointerup","pointercancel","lostpointercapture"])card.addEventListener(evt,release);
    const onResize=()=>{if(!card.hidden){const r=card.getBoundingClientRect();fitScale(zoom);position(r.left,r.top);}};
    window.addEventListener("resize",onResize);
    window.visualViewport?.addEventListener("resize",onResize);
    window.visualViewport?.addEventListener("scroll",onResize);
    next.onclick=()=>{if(step===steps().length-1)close();else{step++;redraw();}};
    back.onclick=()=>{if(step){step--;redraw();}};
    $("#walk-close").onclick=close;
    card.addEventListener("keydown",e=>{if(e.key==="Escape"){e.stopPropagation();close();}});
    $("#walk-copy-link").onclick=async()=>{
      try{const s=steps()[step];
        await navigator.clipboard.writeText(copyUrl(s.copy));
        $("#walk-status").textContent=s.copy==="music"?"Copied. Tap Next step.":`Copied. Paste it into ${device==="android"?"Chrome":"Safari"} to reopen this guide there.`;}
      catch{address.hidden=false;address.focus();address.select();$("#walk-status").textContent="The link is selected. Choose Copy.";}
      onResize();
    };
    view.addEventListener("click",e=>{
      const a=e.target.closest("[data-shortcut-guide]");
      if(!a||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();open(a.dataset.shortcutGuide,a.closest("#home-menu-dialog") ? document.activeElement : a);
    });
    const url=new URL(location.href);
    const requested=url.searchParams.get("guide");
    if(isDevice(requested)){
      url.searchParams.delete("guide");
      history.replaceState(history.state,"",url);
      open(requested);
    }
  }

  route();
  setupShortcutWalkthrough();
})();
