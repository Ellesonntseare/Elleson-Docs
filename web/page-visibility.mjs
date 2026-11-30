// Page elements are ordered vertically; their bottom edges are non-decreasing.
export function firstPageBelow(pages, threshold) {
  let low = 0, high = pages.length
  while (low < high) {
    const middle = low + Math.floor((high - low) / 2)
    if (pages[middle].getBoundingClientRect().bottom > threshold) high = middle
    else low = middle + 1
  }
  return low < pages.length ? low : -1
}
