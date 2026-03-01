import { type gsap } from 'gsap'
import {
  For,
  createEffect,
  on,
  onMount,
  type Accessor,
  type JSX,
  type Setter
} from 'solid-js'

import type { ImageJSON } from '../resources'
import { useState } from '../state'
import { increment, loadGsap } from '../utils'

import type { DesktopImage, HistoryItem } from '../desktop/layout'

const THRESHOLD = 40
const TRAIL_LENGTH = 5

function onMutation<T extends HTMLElement>(
  element: T,
  trigger: (arg0: MutationRecord) => boolean,
  observeOptions: MutationObserverInit = { attributes: true }
): void {
  new MutationObserver((mutations, observer) => {
    for (const mutation of mutations) {
      if (trigger(mutation)) {
        observer.disconnect()
        break
      }
    }
  }).observe(element, observeOptions)
}

export default function TouchStage(props: {
  ijs: ImageJSON[]
  isOpen: Accessor<boolean>
  setIsOpen: Setter<boolean>
  isAnimating: Accessor<boolean>
  cordHist: Accessor<HistoryItem[]>
  setCordHist: Setter<HistoryItem[]>
}): JSX.Element {
  let _gsap: typeof gsap

  // eslint-disable-next-line solid/reactivity
  const imgs: DesktopImage[] = Array<DesktopImage>(props.ijs.length)
  let last = { x: 0, y: 0 }
  let hasMoved = false

  let gsapLoaded = false
  let mounted = false

  const [state, { incIndex }] = useState()
  const stateLength = state().length

  const onTouch: (e: TouchEvent) => void = (e) => {
    if (props.isOpen() || props.isAnimating() || !gsapLoaded || !mounted) return
    const touch = e.touches[0]
    if (!touch) return
    const cord = { x: touch.clientX, y: touch.clientY }
    const travelDist = Math.hypot(cord.x - last.x, cord.y - last.y)

    if (travelDist > THRESHOLD) {
      last = cord
      hasMoved = true
      incIndex()

      const _state = state()
      const newHist = { i: _state.index, ...cord }
      props.setCordHist((prev) => [...prev, newHist].slice(-stateLength))
    }
  }

  const onTouchEnd: () => void = () => {
    if (props.isOpen() || props.isAnimating() || !hasMoved) return
    if (props.cordHist().length > 0) {
      props.setIsOpen(true)
    }
    hasMoved = false
  }

  const setPosition: () => void = () => {
    if (!mounted) return
    if (imgs.length === 0) return
    const _cordHist = props.cordHist()
    if (_cordHist.length === 0) return

    const trailElsIndex = _cordHist.map((el) => el.i)
    const elsTrail = trailElsIndex.map((i) => imgs[i])

    _gsap.set(elsTrail, {
      x: (i: number) => _cordHist[i].x - window.innerWidth / 2,
      y: (i: number) => _cordHist[i].y - window.innerHeight / 2,
      opacity: (i: number) =>
        Math.max(i + 1 + TRAIL_LENGTH <= _cordHist.length ? 0 : 1, 0),
      zIndex: (i: number) => i,
      scale: 0.5
    })
  }

  onMount(() => {
    // preload first 5 images
    imgs.forEach((img, i) => {
      if (i < 5) {
        img.src = img.dataset.loUrl
      }
      // eslint-disable-next-line solid/reactivity
      onMutation(img, (mutation) => {
        if (props.isOpen() || props.isAnimating()) return false
        if (mutation.attributeName !== 'style') return false
        const opacity = parseFloat(img.style.opacity)
        if (opacity !== 1) return false
        if (i + 5 < imgs.length) {
          imgs[i + 5].src = imgs[i + 5].dataset.loUrl
        }
        return true
      })
    })

    // load gsap on first touch
    window.addEventListener(
      'touchstart',
      () => {
        loadGsap()
          .then((g) => {
            _gsap = g
            gsapLoaded = true
          })
          .catch((e) => {
            console.log(e)
          })
      },
      { passive: true, once: true }
    )

    // touch event listeners
    window.addEventListener('touchmove', onTouch, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })

    mounted = true
  })

  createEffect(
    on(
      () => props.cordHist(),
      () => {
        setPosition()
      },
      { defer: true }
    )
  )

  // when gallery closes, reset hasMoved so next drag works
  createEffect(
    on(
      () => props.isOpen(),
      () => {
        if (!props.isOpen()) {
          hasMoved = false
        }
      },
      { defer: true }
    )
  )

  return (
    <div class="stage mobile-stage">
      <For each={props.ijs}>
        {(ij, i) => (
          <img
            ref={imgs[i()]}
            height={ij.loImgH}
            width={ij.loImgW}
            data-hi-url={ij.hiUrl}
            data-hi-img-h={ij.hiImgH}
            data-hi-img-w={ij.hiImgW}
            data-lo-url={ij.loUrl}
            data-lo-img-h={ij.loImgH}
            data-lo-img-w={ij.loImgW}
            alt={ij.alt}
          />
        )}
      </For>
    </div>
  )
}
