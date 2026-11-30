"use client"

import * as React from "react"
import useEmblaCarousel, {
  type UseEmblaCarouselType,
} from "embla-carousel-react"

import { cn } from "@vendure-io/ui/lib/utils"
import { Button } from "@vendure-io/ui/components/atoms/button"
import { useDirection } from "@vendure-io/ui/components/atoms/direction"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useMessages } from "../../lib/format-messages.ts"

type CarouselApi = UseEmblaCarouselType[1]
type UseCarouselParameters = Parameters<typeof useEmblaCarousel>
type CarouselOptions = UseCarouselParameters[0]
type CarouselPlugin = UseCarouselParameters[1]

type CarouselProps = {
  opts?: CarouselOptions
  plugins?: CarouselPlugin
  orientation?: "horizontal" | "vertical"
  setApi?: (api: CarouselApi) => void
}

type CarouselContextProps = {
  carouselRef: ReturnType<typeof useEmblaCarousel>[0]
  api: ReturnType<typeof useEmblaCarousel>[1]
  scrollPrev: () => void
  scrollNext: () => void
  canScrollPrev: boolean
  canScrollNext: boolean
} & CarouselProps

const CarouselContext = React.createContext<CarouselContextProps | null>(null)

function useCarousel() {
  const context = React.useContext(CarouselContext)

  if (!context) {
    throw new Error("useCarousel must be used within a <Carousel />")
  }

  return context
}

function Carousel({
  orientation = "horizontal",
  opts,
  setApi,
  plugins,
  className,
  children,
  "aria-roledescription": roleDescription,
  ...props
}: React.ComponentProps<"div"> & CarouselProps) {
  // `aria-roledescription` defaults to `messages.carousel.region`, "carousel".
  const t = useMessages("carousel", { region: roleDescription })
  // Embla scrolls the other way in right to left, so it needs the direction.
  const direction = useDirection()
  const [carouselRef, api] = useEmblaCarousel(
    {
      direction,
      ...opts,
      axis: orientation === "horizontal" ? "x" : "y",
    },
    plugins
  )
  const [canScrollPrev, setCanScrollPrev] = React.useState(false)
  const [canScrollNext, setCanScrollNext] = React.useState(false)

  const onSelect = React.useCallback((api: CarouselApi) => {
    if (!api) return
    setCanScrollPrev(api.canScrollPrev())
    setCanScrollNext(api.canScrollNext())
  }, [])

  const scrollPrev = React.useCallback(() => {
    api?.scrollPrev()
  }, [api])

  const scrollNext = React.useCallback(() => {
    api?.scrollNext()
  }, [api])

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      // The arrow toward the end side goes to the next slide.
      const toEnd = direction === "rtl" && orientation === "horizontal" ? "ArrowLeft" : "ArrowRight"
      const toStart = toEnd === "ArrowLeft" ? "ArrowRight" : "ArrowLeft"
      if (event.key === toStart) {
        event.preventDefault()
        scrollPrev()
      } else if (event.key === toEnd) {
        event.preventDefault()
        scrollNext()
      }
    },
    [scrollPrev, scrollNext, direction, orientation]
  )

  React.useEffect(() => {
    if (!api || !setApi) return
    setApi(api)
  }, [api, setApi])

  React.useEffect(() => {
    if (!api) return
    onSelect(api)
    api.on("reInit", onSelect)
    api.on("select", onSelect)

    return () => {
      api?.off("select", onSelect)
    }
  }, [api, onSelect])

  return (
    <CarouselContext.Provider
      value={{
        carouselRef,
        api: api,
        opts,
        orientation:
          orientation || (opts?.axis === "y" ? "vertical" : "horizontal"),
        scrollPrev,
        scrollNext,
        canScrollPrev,
        canScrollNext,
      }}
    >
      <div
        onKeyDownCapture={handleKeyDown}
        className={cn("relative", className)}
        role="region"
        aria-roledescription={t.region}
        data-slot="carousel"
        {...props}
      >
        {children}
      </div>
    </CarouselContext.Provider>
  )
}

function CarouselContent({ className, ...props }: React.ComponentProps<"div">) {
  const { carouselRef, orientation } = useCarousel()

  return (
    <div
      ref={carouselRef}
      className="overflow-hidden"
      data-slot="carousel-content"
    >
      <div
        className={cn(
          "flex",
          orientation === "horizontal" ? "-ms-4" : "-mt-4 flex-col",
          className
        )}
        {...props}
      />
    </div>
  )
}

// `aria-roledescription` defaults to `messages.carousel.slide`, "slide".
function CarouselItem({
  className,
  "aria-roledescription": roleDescription,
  ...props
}: React.ComponentProps<"div">) {
  const { orientation } = useCarousel()
  const t = useMessages("carousel", { slide: roleDescription })

  return (
    <div
      role="group"
      aria-roledescription={t.slide}
      data-slot="carousel-item"
      className={cn(
        "min-w-0 shrink-0 grow-0 basis-full",
        orientation === "horizontal" ? "ps-4" : "pt-4",
        className
      )}
      {...props}
    />
  )
}

function CarouselPrevious({
  className,
  variant = "outline",
  size = "icon-sm",
  label,
  ...props
}: React.ComponentProps<typeof Button> & {
  /**
   * Screen-reader text of the button.
   * @default `messages.carousel.previous`, "Previous slide"
   */
  label?: string
}) {
  const { orientation, scrollPrev, canScrollPrev } = useCarousel()
  const t = useMessages("carousel", { previous: label })

  return (
    <Button
      data-slot="carousel-previous"
      variant={variant}
      size={size}
      className={cn(
        "absolute touch-manipulation rounded-full",
        orientation === "horizontal"
          ? "top-1/2 -start-12 -translate-y-1/2"
          : "-top-12 left-1/2 -translate-x-1/2 rotate-90",
        className
      )}
      disabled={!canScrollPrev}
      onClick={scrollPrev}
      {...props}
    >
      <ChevronLeftIcon className={cn(orientation === "horizontal" && "rtl:rotate-180")} />
      <span className="sr-only">{t.previous}</span>
    </Button>
  )
}

function CarouselNext({
  className,
  variant = "outline",
  size = "icon-sm",
  label,
  ...props
}: React.ComponentProps<typeof Button> & {
  /**
   * Screen-reader text of the button.
   * @default `messages.carousel.next`, "Next slide"
   */
  label?: string
}) {
  const { orientation, scrollNext, canScrollNext } = useCarousel()
  const t = useMessages("carousel", { next: label })

  return (
    <Button
      data-slot="carousel-next"
      variant={variant}
      size={size}
      className={cn(
        "absolute touch-manipulation rounded-full",
        orientation === "horizontal"
          ? "top-1/2 -end-12 -translate-y-1/2"
          : "-bottom-12 left-1/2 -translate-x-1/2 rotate-90",
        className
      )}
      disabled={!canScrollNext}
      onClick={scrollNext}
      {...props}
    >
      <ChevronRightIcon className={cn(orientation === "horizontal" && "rtl:rotate-180")} />
      <span className="sr-only">{t.next}</span>
    </Button>
  )
}

export {
  type CarouselApi,
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  useCarousel,
}
