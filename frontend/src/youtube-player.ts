export interface YouTubePlayer {
  playVideo():void
  pauseVideo():void
  loadVideoById(videoId:string):void
  seekTo(seconds:number,allowSeekAhead:boolean):void
  getCurrentTime():number
  getDuration():number
  setVolume(volume:number):void
  getVolume():number
  isMuted():boolean
  unMute():void
  destroy():void
}

type PlayerEvents = {
  onReady:(event:{target:YouTubePlayer})=>void
  onStateChange:(event:{data:number})=>void
  onError:()=>void
}
type YouTubeAPI = {Player:new(frame:HTMLIFrameElement,options:{events:PlayerEvents})=>YouTubePlayer}
type YouTubeWindow = Window & {YT?:YouTubeAPI;onYouTubeIframeAPIReady?:()=>void}
// YouTube exposes one page-wide ready callback, so share the in-flight script load.
let loading:Promise<YouTubeAPI>|undefined

export function loadYouTubePlayer():Promise<YouTubeAPI> {
  const browser = window as YouTubeWindow
  if (browser.YT?.Player) return Promise.resolve(browser.YT)
  if (!loading) {
    loading = new Promise((resolve,reject)=>{
      const script = document.createElement('script')
      function fail() {
        clearTimeout(timeout)
        browser.onYouTubeIframeAPIReady = undefined
        script.remove()
        loading = undefined
        reject(new Error('YouTube controls are unavailable.'))
      }
      const timeout = window.setTimeout(fail,8000)
      browser.onYouTubeIframeAPIReady = () => {
        if (!browser.YT?.Player) {fail();return}
        clearTimeout(timeout)
        browser.onYouTubeIframeAPIReady = undefined
        resolve(browser.YT)
      }
      script.src = 'https://www.youtube.com/iframe_api'
      script.async = true
      script.addEventListener('error',fail,{once:true})
      document.head.append(script)
    })
  }
  return loading
}
