import React, { useState, useRef } from 'react'

import styles from './styles.module.css'

import Icon from 'components/common/icon'
import ProgressSpinner from 'components/common/progress-spinner'
import classNames from 'components/common/class-names'
import useOutsideClick from 'hooks/use-outside-click'

const FILTERS_LABELS = [
  'Field',
  'Year',
  'Type',
  'Author',
  'Language',
  'Publisher',
]

const Facet = ({ label }: any) => {
  const [isComponentVisible, setIsComponentVisible] = useState(false)

  const node = useRef()

  const toggleVisibleComponent = () => {
    setIsComponentVisible(!isComponentVisible)
  }

  const hideFilterBox = () => {
    setIsComponentVisible(false)
  }

  useOutsideClick(node, hideFilterBox)

  return (
    <li className={styles['bar-item-wrapper']} ref={node}>
      <div
        className={classNames.use(styles['bar-item'])}
        onClick={toggleVisibleComponent}
        role="presentation"
      >
        <p>{label}</p>
        <Icon className={styles.barItemIcon} src="#menu-down" />
      </div>
      {isComponentVisible && <Box />}
    </li>
  )
}

const Box = () => (
  <div className={classNames.use(styles['filter-box'], styles['loading-box'])}>
    <ProgressSpinner />
    <span>Loading</span>
  </div>
)

const LoadingBlock = () => (
  <div className={styles['loading-block']}>
    {FILTERS_LABELS.map((item: any) => (
      <Facet label={item} key={item} />
    ))}
  </div>
)

export default LoadingBlock
