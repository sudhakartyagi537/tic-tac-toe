(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const cells = [...document.querySelectorAll(".cell")];
  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  let board = Array(9).fill(""), turn = "X", mode = "friend", active = true;
  let round = 1, history = [], winning = [], aiTimer;
  let scores = {X:0,O:0,draws:0};
  try { const s = JSON.parse(localStorage.getItem("ttt-scores")); if (s && ["X","O","draws"].every(k => Number.isInteger(s[k]) && s[k]>=0)) scores=s; } catch (_) {}

  const name = p => mode === "computer" && p === "O" ? "Computer" : `Player ${p}`;
  function save(){ try { localStorage.setItem("ttt-scores", JSON.stringify(scores)); } catch (_) {} }
  function scoreView(){
    $("scoreX").textContent=scores.X; $("scoreO").textContent=scores.O; $("scoreDraw").textContent=scores.draws;
    $("scoreXLabel").textContent=mode==="computer"?"YOU (X)":"PLAYER X";
    $("scoreOLabel").textContent=mode==="computer"?"COMPUTER":"PLAYER O";
  }
  function winner(state){
    for(const line of lines){const [a,b,c]=line;if(state[a]&&state[a]===state[b]&&state[a]===state[c])return {player:state[a],line};}
    return null;
  }
  function render(){
    cells.forEach((cell,i)=>{
      cell.textContent=board[i]; cell.className="cell";
      if(board[i])cell.classList.add(board[i]==="X"?"xmark":"omark");
      if(winning.includes(i))cell.classList.add("winning");
      cell.disabled=!active||!!board[i]||(mode==="computer"&&turn==="O");
      const positions=["Top left","Top middle","Top right","Middle left","Center","Middle right","Bottom left","Bottom middle","Bottom right"];
      cell.setAttribute("aria-label",`${positions[i]}, ${board[i]||"empty"}`);
    });
    $("roundTitle").textContent=`Round ${round}`;
    $("roundBadge").textContent=active?`${turn} TO PLAY`:"ROUND OVER";
    $("bannerSymbol").textContent=turn; $("bannerSymbol").className=`symbol ${turn.toLowerCase()}`;
    $("turnTitle").textContent=active?(mode==="computer"&&turn==="O"?"Computer is thinking...":`${name(turn)}'s turn`):"Round finished";
    $("turnSubtitle").textContent=active?(turn==="O"&&mode==="computer"?"The computer is choosing a move":"Choose an empty square"):"Start a new round whenever you're ready";
    $("xLabel").textContent=mode==="computer"?"You (X)":"Player X";
    $("oLabel").textContent=mode==="computer"?"Computer (O)":"Player O";
    $("oDescription").textContent=mode==="computer"?"AI opponent":"Second move";
    $("xTurnTag").textContent=active&&turn==="X"?"YOUR TURN":"READY";
    $("oTurnTag").textContent=active&&turn==="O"?"YOUR TURN":"WAITING";
    $("undoMove").disabled=!active||history.length===0;
    scoreView();
  }
  function end(result){
    active=false;
    if(result){scores[result.player]++;winning=result.line;}else scores.draws++;
    save(); render();
    $("resultIcon").textContent=result?(result.player==="X"?"🎉":"🏆"):"🤝";
    $("resultTitle").textContent=result?`${name(result.player)} wins!`:"It's a draw!";
    $("resultMessage").textContent=result?(mode==="computer"&&result.player==="O"?"The computer got this one. Fancy a rematch?":"A brilliant game. Ready for another round?"):"A perfectly matched game. Time for a rematch?";
    $("resultOverlay").hidden=false; $("playAgain").focus();
  }
  function place(i,p){
    board[i]=p;history.push({i,p});
    const w=winner(board);
    if(w)end(w);else if(board.every(Boolean))end(null);
    else{turn=p==="X"?"O":"X";render();if(mode==="computer"&&turn==="O")aiTimer=setTimeout(computerMove,400);}
  }
  function clickCell(i){if(!active||board[i]||(mode==="computer"&&turn==="O"))return;place(i,turn);}
  function minimax(state,maximizing,depth){
    const w=winner(state);if(w?.player==="O")return 10-depth;if(w?.player==="X")return depth-10;if(state.every(Boolean))return 0;
    let best=maximizing?-Infinity:Infinity;
    for(let i=0;i<9;i++)if(!state[i]){state[i]=maximizing?"O":"X";const v=minimax(state,!maximizing,depth+1);state[i]="";best=maximizing?Math.max(best,v):Math.min(best,v);}
    return best;
  }
  function bestMove(){
    let best=-Infinity,choices=[];
    for(let i=0;i<9;i++)if(!board[i]){board[i]="O";const value=minimax(board,false,0);board[i]="";if(value>best){best=value;choices=[i];}else if(value===best)choices.push(i);}
    return choices[Math.floor(Math.random()*choices.length)];
  }
  function computerMove(){
    if(!active||mode!=="computer"||turn!=="O")return;
    const available=board.map((v,i)=>v?null:i).filter(v=>v!==null);
    let move;
    if($("difficulty").value==="easy")move=available[Math.floor(Math.random()*available.length)];
    else if($("difficulty").value==="medium"&&Math.random()<.4)move=available[Math.floor(Math.random()*available.length)];
    else move=bestMove();
    if(move!==undefined)place(move,"O");
  }
  function newRound(increment=false){
    clearTimeout(aiTimer);if(increment)round++;
    board=Array(9).fill("");turn="X";active=true;history=[];winning=[];$("resultOverlay").hidden=true;render();
  }
  function undo(){
    if(!active||!history.length)return;clearTimeout(aiTimer);
    const last=history.pop();board[last.i]="";
    if(mode==="computer"){
      if(history.length&&history[history.length-1].p==="X"){const human=history.pop();board[human.i]="";}
      turn="X";
    }else turn=last.p;
    render();
  }
  function setMode(next){
    if(mode===next)return;mode=next;
    $("friendMode").classList.toggle("active",mode==="friend");$("computerMode").classList.toggle("active",mode==="computer");
    $("friendMode").setAttribute("aria-pressed",String(mode==="friend"));$("computerMode").setAttribute("aria-pressed",String(mode==="computer"));
    $("difficultyField").hidden=mode!=="computer";round=1;newRound();scoreView();
  }
  cells.forEach(cell=>cell.addEventListener("click",()=>clickCell(Number(cell.dataset.index))));
  $("friendMode").addEventListener("click",()=>setMode("friend"));
  $("computerMode").addEventListener("click",()=>setMode("computer"));
  $("newRound").addEventListener("click",()=>newRound(true));
  $("playAgain").addEventListener("click",()=>newRound(true));
  $("closeResult").addEventListener("click",()=>$("resultOverlay").hidden=true);
  $("undoMove").addEventListener("click",undo);
  $("difficulty").addEventListener("change",()=>newRound());
  $("resetScores").addEventListener("click",()=>{scores={X:0,O:0,draws:0};save();scoreView();});
  render();
})();