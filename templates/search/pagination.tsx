import React, { useEffect } from 'react'
import { useRouter } from 'next/router'

import styles from './styles.module.css'

import Icon from 'components/common/icon'
import classNames from 'components/common/class-names'
import Button from 'components/common/button'
import { usePagination, DOTS } from 'hooks/use-pagination'

const Pagination = ({ totalCount, pageSize, siblingCount, urlPage }: any) => {
  const [currentPage, setCurrentPage] = React.useState(urlPage)

  useEffect(() => {
    setCurrentPage(urlPage)
  }, [urlPage])

  const router = useRouter()

  const onPageChange = (number?: any) => {
    router.push({
      pathname: '/search',
      query: {
        ...router.query,
        page: number,
      },
    })
    setCurrentPage(number)
  }

  const paginationRange: any = usePagination({
    currentPage,
    totalCount,
    siblingCount,
    pageSize,
  })

  // If there are less than 2 times in pagination range
  // We shall not render the component
  if (currentPage === 0 || paginationRange.length < 2) return null

  const lastPage = paginationRange[paginationRange.length - 1]

  const onNext = () => {
    onPageChange(currentPage + 1)
  }

  const onPrevious = () => {
    onPageChange(currentPage - 1)
  }

  const setPageValue = (pageNumber?: any) => {
    let pageValue = ''

    if (pageNumber === 1 && currentPage >= 5) pageValue = 'first'
    else if (lastPage === pageNumber && lastPage >= 5) pageValue = 'last'
    else pageValue = pageNumber

    return pageValue
  }

  return (
    <ul className={styles.pagination}>
      <li>
        <Button
          onClick={onPrevious}
          className={classNames.use(styles['pagination-item'], {
            [styles['pagination-item-disabled']]: currentPage === 1,
          })}
          disabled={currentPage === 1}
        >
          <Icon src="#chevron-left" />
        </Button>
      </li>
      {paginationRange.map((pageNumber: any) => {
        if (pageNumber === DOTS) {
          return (
            <li key={Math.random() * 100} className={styles['pagination-dots']}>
              &#8230;
            </li>
          )
        }

        return (
          <li key={pageNumber}>
            <Button
              className={classNames.use(styles['pagination-item'], {
                [styles['pagination-item-active']]: pageNumber === currentPage,
              })}
              onClick={() => onPageChange(pageNumber)}
            >
              {setPageValue(pageNumber)}
            </Button>
          </li>
        )
      })}
      <li>
        <Button
          className={classNames.use(styles['pagination-item'], {
            [styles['pagination-item-disabled']]: currentPage === lastPage,
          })}
          onClick={onNext}
        >
          <Icon src="#chevron-right" />
        </Button>
      </li>
    </ul>
  )
}

export default Pagination
