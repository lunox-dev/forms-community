export interface DashboardComponent {
    type:
      | "card"
      | "statCard"
      | "table"
      | "tabs"
      | "tabContent"
      | "grid"
      | "chart"
      | "badge"
      | "expandableTable"
      | "cardList"
    id: string
    title?: string
    description?: string
    className?: string
    icon?: string
    dataSource?: string
    children?: DashboardComponent[]
    props?: Record<string, any>
  }
  
  export interface DashboardConfig {
    title: string
    description?: string
    layout: DashboardComponent[]
  }
  